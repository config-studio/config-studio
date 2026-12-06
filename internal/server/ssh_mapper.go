package server

import (
	"config-studio/internal/hosts"
	"config-studio/internal/ssh"
)

// HostToSSHConfig converts a saved hosts.Host record into an ssh.Config,
// preserving authentication fields, timeout, and jump host configuration.
func HostToSSHConfig(h *hosts.Host) *ssh.Config {
	if h == nil {
		return nil
	}
	cfg := &ssh.Config{
		Host:       h.Host,
		Port:       h.Port,
		User:       h.User,
		AuthType:   string(h.AuthType),
		IdentityID: h.IdentityID,
		Password:   h.Password,
		PrivateKey: h.PrivateKey,
		Passphrase: h.Passphrase,
		TimeoutSec: h.TimeoutSec,
	}
	if h.ProxyJump != "" {
		cfg.JumpHost = &ssh.Config{Host: h.ProxyJump}
	}
	return cfg
}
