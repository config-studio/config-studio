package ssh

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"strings"
	"sync"
	"time"

	gossh "golang.org/x/crypto/ssh"
)

const (
	defaultPoolIdleTTL       = 3 * time.Minute
	defaultKeepaliveInterval = 30 * time.Second
	defaultMaxPoolConns      = 32
	keepaliveTimeout         = 5 * time.Second
)

type poolEntry struct {
	key        string
	client     *gossh.Client
	activeRefs int
	lastUsed   time.Time
	broken     bool
}

func cloneConfig(cfg *Config) *Config {
	if cfg == nil {
		return nil
	}
	cp := *cfg
	if cfg.JumpHost != nil {
		cp.JumpHost = cloneConfig(cfg.JumpHost)
	}
	return &cp
}

func writeConfigKey(b *strings.Builder, cfg *Config) {
	if cfg == nil {
		b.WriteString("nil;")
		return
	}
	fmt.Fprintf(b, "%s|%d|%s|%s|%s|%s|%s|%s|",
		strings.TrimSpace(cfg.Host),
		cfg.NormalizedPort(),
		strings.TrimSpace(cfg.User),
		strings.TrimSpace(cfg.AuthType),
		strings.TrimSpace(cfg.IdentityID),
		cfg.Password,
		strings.TrimSpace(cfg.PrivateKey),
		cfg.Passphrase,
	)
	if cfg.JumpHost != nil && cfg.JumpHost.Host != "" {
		b.WriteString("jump[")
		writeConfigKey(b, cfg.JumpHost)
		b.WriteString("]")
	}
}

func buildPoolKey(cfg *Config) string {
	var b strings.Builder
	writeConfigKey(&b, cfg)
	sum := sha256.Sum256([]byte(b.String()))
	return hex.EncodeToString(sum[:])
}

// initPool initializes pool fields and starts the background maintenance loop.
func (m *ClientManager) initPool() {
	m.pool = make(map[string]*poolEntry)
	if m.idleTTL <= 0 {
		m.idleTTL = defaultPoolIdleTTL
	}
	if m.keepaliveInterval <= 0 {
		m.keepaliveInterval = defaultKeepaliveInterval
	}
	if m.maxPoolConns <= 0 {
		m.maxPoolConns = defaultMaxPoolConns
	}
	m.poolStop = make(chan struct{})
	m.poolOnce = sync.Once{}
	go m.maintenanceLoop()
}

// Acquire returns an active multiplexed *gossh.Client from the pool or dials a new one.
// Call release(true) if session/SFTP creation failed due to a broken transport so the entry is evicted.
func (m *ClientManager) Acquire(ctx context.Context, cfg *Config) (*gossh.Client, func(broken bool), error) {
	cfgCopy := cloneConfig(cfg)
	if err := m.ResolveCredentials(cfgCopy); err != nil {
		return nil, nil, err
	}

	key := buildPoolKey(cfgCopy)

	m.poolMu.Lock()
	if m.poolClosed {
		m.poolMu.Unlock()
		return nil, nil, fmt.Errorf("ssh client manager is closed")
	}
	if entry, ok := m.pool[key]; ok && !entry.broken {
		entry.activeRefs++
		entry.lastUsed = time.Now()
		m.poolMu.Unlock()
		return entry.client, m.makeRelease(key, entry), nil
	}
	m.poolMu.Unlock()

	newClient, err := m.Dial(ctx, cfgCopy)
	if err != nil {
		return nil, nil, err
	}

	m.poolMu.Lock()
	if m.poolClosed {
		m.poolMu.Unlock()
		_ = newClient.Close()
		return nil, nil, fmt.Errorf("ssh client manager is closed")
	}

	if existing, ok := m.pool[key]; ok && !existing.broken {
		existing.activeRefs++
		existing.lastUsed = time.Now()
		m.poolMu.Unlock()
		_ = newClient.Close()
		return existing.client, m.makeRelease(key, existing), nil
	}

	var evicted *gossh.Client
	if len(m.pool) >= m.maxPoolConns {
		evicted = m.evictOldestIdleLocked()
	}

	entry := &poolEntry{
		key:        key,
		client:     newClient,
		activeRefs: 1,
		lastUsed:   time.Now(),
	}
	m.pool[key] = entry
	m.poolMu.Unlock()

	if evicted != nil {
		_ = evicted.Close()
	}

	return entry.client, m.makeRelease(key, entry), nil
}

func (m *ClientManager) makeRelease(key string, entry *poolEntry) func(broken bool) {
	var once sync.Once
	return func(broken bool) {
		once.Do(func() {
			var toClose *gossh.Client

			m.poolMu.Lock()
			if entry.activeRefs > 0 {
				entry.activeRefs--
			}
			entry.lastUsed = time.Now()
			if broken {
				entry.broken = true
				if cur, ok := m.pool[key]; ok && cur == entry {
					delete(m.pool, key)
				}
				if entry.activeRefs == 0 {
					toClose = entry.client
				}
			}
			m.poolMu.Unlock()

			if toClose != nil {
				_ = toClose.Close()
			}
		})
	}
}

func (m *ClientManager) evictOldestIdleLocked() *gossh.Client {
	var oldestKey string
	var oldestEntry *poolEntry
	for k, e := range m.pool {
		if e.activeRefs == 0 {
			if oldestEntry == nil || e.lastUsed.Before(oldestEntry.lastUsed) {
				oldestKey = k
				oldestEntry = e
			}
		}
	}
	if oldestEntry != nil {
		delete(m.pool, oldestKey)
		oldestEntry.broken = true
		return oldestEntry.client
	}
	return nil
}

func (m *ClientManager) maintenanceLoop() {
	ticker := time.NewTicker(m.keepaliveInterval)
	defer ticker.Stop()

	for {
		select {
		case <-m.poolStop:
			return
		case <-ticker.C:
			m.runMaintenanceTick()
		}
	}
}

func (m *ClientManager) runMaintenanceTick() {
	now := time.Now()
	var toClose []*gossh.Client
	var toPing []*poolEntry

	m.poolMu.Lock()
	if m.poolClosed {
		m.poolMu.Unlock()
		return
	}
	for k, entry := range m.pool {
		if entry.activeRefs == 0 && now.Sub(entry.lastUsed) > m.idleTTL {
			delete(m.pool, k)
			entry.broken = true
			toClose = append(toClose, entry.client)
		} else if !entry.broken {
			toPing = append(toPing, entry)
		}
	}
	m.poolMu.Unlock()

	for _, c := range toClose {
		_ = c.Close()
	}

	for _, entry := range toPing {
		if !pingSSHClient(entry.client, keepaliveTimeout) {
			var dead *gossh.Client
			m.poolMu.Lock()
			entry.broken = true
			if cur, ok := m.pool[entry.key]; ok && cur == entry {
				delete(m.pool, entry.key)
			}
			if entry.activeRefs == 0 {
				dead = entry.client
			}
			m.poolMu.Unlock()
			if dead != nil {
				_ = dead.Close()
			}
		}
	}
}

func pingSSHClient(client *gossh.Client, timeout time.Duration) bool {
	done := make(chan error, 1)
	go func() {
		_, _, err := client.SendRequest("keepalive@openssh.com", true, nil)
		done <- err
	}()
	select {
	case err := <-done:
		return err == nil
	case <-time.After(timeout):
		return false
	}
}

// Close closes all pooled SSH connections and stops background maintenance.
func (m *ClientManager) Close() error {
	m.poolOnce.Do(func() {
		if m.poolStop != nil {
			close(m.poolStop)
		}
	})

	m.poolMu.Lock()
	m.poolClosed = true
	clients := make([]*gossh.Client, 0, len(m.pool))
	for k, entry := range m.pool {
		entry.broken = true
		clients = append(clients, entry.client)
		delete(m.pool, k)
	}
	m.poolMu.Unlock()

	for _, c := range clients {
		_ = c.Close()
	}
	return nil
}
