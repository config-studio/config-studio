package ssh

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"errors"
	"net"
	"sync/atomic"
	"testing"
	"time"

	gossh "golang.org/x/crypto/ssh"
)

func startTestSSHServer(t *testing.T, expectedPassword string) (addr string, acceptCount *atomic.Int32, closeAll func()) {
	t.Helper()

	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatalf("failed to generate host key: %v", err)
	}
	signer, err := gossh.NewSignerFromKey(key)
	if err != nil {
		t.Fatalf("failed to create signer: %v", err)
	}

	cfg := &gossh.ServerConfig{
		PasswordCallback: func(c gossh.ConnMetadata, pass []byte) (*gossh.Permissions, error) {
			if string(pass) == expectedPassword {
				return nil, nil
			}
			return nil, errors.New("invalid password")
		},
	}
	cfg.AddHostKey(signer)

	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("failed to listen: %v", err)
	}

	var count atomic.Int32
	var activeConns atomic.Pointer[net.Conn]
	stop := make(chan struct{})

	go func() {
		for {
			conn, err := ln.Accept()
			if err != nil {
				return
			}
			count.Add(1)
			activeConns.Store(&conn)

			go func(c net.Conn) {
				defer c.Close()
				sConn, chans, reqs, err := gossh.NewServerConn(c, cfg)
				if err != nil {
					return
				}
				defer sConn.Close()
				go gossh.DiscardRequests(reqs)

				for newChan := range chans {
					if newChan.ChannelType() != "session" {
						_ = newChan.Reject(gossh.UnknownChannelType, "unknown channel type")
						continue
					}
					ch, requests, err := newChan.Accept()
					if err != nil {
						continue
					}
					go func(ch gossh.Channel, reqs <-chan *gossh.Request) {
						defer ch.Close()
						for req := range reqs {
							if req.Type == "exec" {
								if req.WantReply {
									_ = req.Reply(true, nil)
								}
								_, _ = ch.Write([]byte("ok\n"))
								_, _ = ch.SendRequest("exit-status", false, gossh.Marshal(struct{ Status uint32 }{0}))
								return
							}
							if req.WantReply {
								_ = req.Reply(false, nil)
							}
						}
					}(ch, requests)
				}
			}(conn)
		}
	}()

	t.Cleanup(func() {
		close(stop)
		_ = ln.Close()
	})

	return ln.Addr().String(), &count, func() {
		if ptr := activeConns.Load(); ptr != nil && *ptr != nil {
			_ = (*ptr).Close()
		}
	}
}

func parseHostPort(t *testing.T, addr string) (string, int) {
	t.Helper()
	host, portStr, err := net.SplitHostPort(addr)
	if err != nil {
		t.Fatalf("SplitHostPort: %v", err)
	}
	var port int
	for _, ch := range portStr {
		port = port*10 + int(ch-'0')
	}
	return host, port
}

func TestPoolReuseAndReconnect(t *testing.T) {
	addr, acceptCount, dropServerConn := startTestSSHServer(t, "secret1")
	host, port := parseHostPort(t, addr)

	mgr := NewClientManager(nil)
	defer mgr.Close()

	cfg := &Config{
		Host:     host,
		Port:     port,
		User:     "tester",
		AuthType: "password",
		Password: "secret1",
	}

	for i := 0; i < 5; i++ {
		res, err := mgr.ExecuteCommand(context.Background(), cfg, &ExecRequest{
			Cmd: "echo ok",
		})
		if err != nil {
			t.Fatalf("ExecuteCommand %d error: %v", i, err)
		}
		if res.ExitCode != 0 || res.Stdout != "ok\n" {
			t.Fatalf("unexpected result on call %d: %+v", i, res)
		}
	}

	if got := acceptCount.Load(); got != 1 {
		t.Fatalf("expected 1 TCP connection for 5 calls, got %d", got)
	}

	// Force-close server-side connection and verify transparent reconnect
	dropServerConn()
	time.Sleep(30 * time.Millisecond)

	res, err := mgr.ExecuteCommand(context.Background(), cfg, &ExecRequest{
		Cmd: "echo ok",
	})
	if err != nil {
		t.Fatalf("ExecuteCommand after drop error: %v", err)
	}
	if res.ExitCode != 0 || res.Stdout != "ok\n" {
		t.Fatalf("unexpected result after drop: %+v", res)
	}
	if got := acceptCount.Load(); got != 2 {
		t.Fatalf("expected 2 TCP connections after reconnect, got %d", got)
	}
}

func TestPoolKeySeparationOnCredentialChange(t *testing.T) {
	cfg1 := &Config{Host: "10.0.0.1", Port: 22, User: "root", AuthType: "password", Password: "p1"}
	cfg2 := &Config{Host: "10.0.0.1", Port: 22, User: "root", AuthType: "password", Password: "p2"}

	if buildPoolKey(cfg1) == buildPoolKey(cfg2) {
		t.Fatal("expected different pool keys when password changes")
	}
}

func TestPoolIdleTTLEviction(t *testing.T) {
	addr, acceptCount, _ := startTestSSHServer(t, "secret1")
	host, port := parseHostPort(t, addr)

	mgr := &ClientManager{}
	mgr.idleTTL = 40 * time.Millisecond
	mgr.keepaliveInterval = 20 * time.Millisecond
	mgr.maxPoolConns = 4
	mgr.initPool()
	defer mgr.Close()

	cfg := &Config{
		Host:     host,
		Port:     port,
		User:     "tester",
		AuthType: "password",
		Password: "secret1",
	}

	_, release, err := mgr.Acquire(context.Background(), cfg)
	if err != nil {
		t.Fatalf("Acquire failed: %v", err)
	}
	release(false)

	time.Sleep(120 * time.Millisecond)

	mgr.poolMu.Lock()
	poolLen := len(mgr.pool)
	mgr.poolMu.Unlock()
	if poolLen != 0 {
		t.Fatalf("expected pool entry to be evicted after idleTTL, got len=%d", poolLen)
	}

	// Next acquire should dial a new connection
	_, release2, err := mgr.Acquire(context.Background(), cfg)
	if err != nil {
		t.Fatalf("second Acquire failed: %v", err)
	}
	release2(false)

	if got := acceptCount.Load(); got != 2 {
		t.Fatalf("expected 2 TCP connections after TTL eviction, got %d", got)
	}
}
