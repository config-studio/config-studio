package fleet

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"config-studio/internal/agent"
	"config-studio/internal/secrets"
	"config-studio/internal/ssh"
)

// UninstallAgentOptions configures agent removal on a fleet node.
type UninstallAgentOptions struct {
	UseSudo      bool `json:"useSudo"`
	RemoveConfig bool `json:"removeConfig"`
}

// UninstallAgentResult captures the outcome of agent uninstallation.
type UninstallAgentResult struct {
	Success     bool     `json:"success"`
	Method      string   `json:"method,omitempty"` // "ssh" or "rest"
	Logs        []string `json:"logs"`
	Unsupported bool     `json:"unsupported,omitempty"`
	ManualCmd   string   `json:"manualCmd,omitempty"`
	Error       string   `json:"error,omitempty"`
}

func buildAgentTOTPHeaders(srv *ServerNode, secMgr *secrets.Manager) (string, string, error) {
	if secMgr == nil {
		return "", "", fmt.Errorf("secrets manager not initialized")
	}
	vaultKey := ""
	if srv.Connection.Agent != nil {
		vaultKey = strings.TrimSpace(srv.Connection.Agent.VaultSecret)
		if vaultKey == "" {
			vaultKey = strings.TrimSpace(srv.Connection.Agent.SecretRef)
		}
	}
	if vaultKey == "" {
		vaultKey = "agent:" + srv.ID
	}

	secVal, err := secMgr.Get(vaultKey)
	if err != nil || secVal == "" {
		return "", "", fmt.Errorf("failed to load agent credentials from Vault (%s): %v", vaultKey, err)
	}

	var creds struct {
		KeyID  string `json:"keyId"`
		Secret string `json:"secret"`
	}
	keyID := "cs_key"
	totpSecret := secVal
	if json.Unmarshal([]byte(secVal), &creds) == nil && creds.KeyID != "" {
		keyID = creds.KeyID
		totpSecret = creds.Secret
	}

	otp, _ := agent.GenerateTOTP(totpSecret, time.Now(), 6)
	nonceBytes := make([]byte, 8)
	_, _ = rand.Read(nonceBytes)
	nonce := fmt.Sprintf("%d-%s", time.Now().UnixNano(), hex.EncodeToString(nonceBytes))

	authHeader := fmt.Sprintf("Bearer %s", keyID)
	if otp != "" {
		authHeader = fmt.Sprintf("Bearer %s:%s", keyID, otp)
	}
	return authHeader, nonce, nil
}

// UpgradeAgentViaREST performs an atomic self-update on an agent-only node via POST /api/agent/upgrade.
func (m *Manager) UpgradeAgentViaREST(ctx context.Context, srv *ServerNode, opts InstallAgentOptions, secMgr *secrets.Manager) (*InstallAgentResult, error) {
	if srv == nil || srv.Connection.Agent == nil || !srv.Connection.Agent.Enabled || strings.TrimSpace(srv.Connection.Agent.URL) == "" {
		return nil, fmt.Errorf("remote agent URL is not configured for server %q", srv.ID)
	}

	agentURL := strings.TrimRight(strings.TrimSpace(srv.Connection.Agent.URL), "/")
	result := &InstallAgentResult{
		Logs:     make([]string, 0),
		AgentURL: agentURL,
	}
	addLog := func(format string, a ...any) {
		result.Logs = append(result.Logs, fmt.Sprintf(format, a...))
	}

	addLog("Режим обновления: REST API self-update (%s)", agentURL)

	authHeader, nonce, err := buildAgentTOTPHeaders(srv, secMgr)
	if err != nil {
		addLog("Ошибка авторизации Vault: %v", err)
		result.Error = err.Error()
		return result, err
	}

	// 1. Query /api/status to detect OS, architecture, and current version
	statusReq, err := http.NewRequestWithContext(ctx, http.MethodGet, agentURL+"/api/status", nil)
	if err != nil {
		result.Error = err.Error()
		return result, err
	}
	statusReq.Header.Set("Authorization", authHeader)
	statusReq.Header.Set("X-Nonce", nonce)

	statusResp, err := m.httpClient.Do(statusReq)
	if err != nil {
		addLog("Не удалось подключиться к агенту: %v", err)
		result.Error = err.Error()
		return result, err
	}
	statusBytes, _ := io.ReadAll(io.LimitReader(statusResp.Body, 1<<20))
	_ = statusResp.Body.Close()
	if statusResp.StatusCode < 200 || statusResp.StatusCode >= 300 {
		err := fmt.Errorf("agent /api/status returned HTTP %d", statusResp.StatusCode)
		addLog("Ошибка статуса агента: %v", err)
		result.Error = err.Error()
		return result, err
	}

	var statusInfo struct {
		Version string `json:"version"`
		OS      string `json:"os"`
		Arch    string `json:"arch"`
	}
	_ = json.Unmarshal(statusBytes, &statusInfo)
	targetOS := strings.ToLower(strings.TrimSpace(statusInfo.OS))
	if targetOS == "" {
		targetOS = "linux"
	}
	targetArch := strings.ToLower(strings.TrimSpace(statusInfo.Arch))
	if targetArch == "" {
		targetArch = "amd64"
	}
	prevVer := statusInfo.Version
	if prevVer == "" {
		prevVer = "unknown"
	}
	addLog("Текущий агент: v%s (%s/%s)", prevVer, targetOS, targetArch)

	if targetOS != "linux" {
		err := fmt.Errorf("удалённое обновление по REST сейчас поддерживается только для Linux (обнаружено %s)", targetOS)
		addLog("Ошибка: %v", err)
		result.Error = err.Error()
		return result, err
	}

	// 2. Locate matching binary
	binaryName := fmt.Sprintf("config-studio-agent-linux-%s", targetArch)
	binReader, _, binSource, err := getAgentBinaryStream(m.dataDir, opts.AgentsDir, binaryName)
	if err != nil {
		addLog("Ошибка поиска бинарника %s: %v", binaryName, err)
		result.Error = err.Error()
		return result, err
	}
	binBytes, err := io.ReadAll(binReader)
	_ = binReader.Close()
	if err != nil {
		result.Error = err.Error()
		return result, err
	}
	sum := sha256.Sum256(binBytes)
	shaHex := hex.EncodeToString(sum[:])
	addLog("Подготовлен бинарник %s (%d байт, SHA-256: %s...)", binSource, len(binBytes), shaHex[:12])

	// 3. Upload binary via POST /api/agent/upgrade
	upAuth, upNonce, err := buildAgentTOTPHeaders(srv, secMgr)
	if err != nil {
		result.Error = err.Error()
		return result, err
	}
	upCtx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()

	upReq, err := http.NewRequestWithContext(upCtx, http.MethodPost, agentURL+"/api/agent/upgrade", bytes.NewReader(binBytes))
	if err != nil {
		result.Error = err.Error()
		return result, err
	}
	upReq.Header.Set("Authorization", upAuth)
	upReq.Header.Set("X-Nonce", upNonce)
	upReq.Header.Set("X-SHA256", shaHex)
	upReq.Header.Set("Content-Type", "application/octet-stream")

	addLog("Отправка бинарника на %s/api/agent/upgrade...", agentURL)
	upResp, err := m.httpClient.Do(upReq)
	if err != nil {
		addLog("Ошибка загрузки обновления: %v", err)
		result.Error = err.Error()
		return result, err
	}
	upBody, _ := io.ReadAll(io.LimitReader(upResp.Body, 1<<20))
	_ = upResp.Body.Close()

	if upResp.StatusCode == http.StatusNotFound {
		err := fmt.Errorf("Агент версии %s не поддерживает удалённое обновление по REST API (требуется v2.3.27+). Обновите бинарник один раз вручную — дальнейшие обновления будут работать в 1 клик", prevVer)
		addLog("%v", err)
		result.Error = err.Error()
		return result, err
	}
	if upResp.StatusCode < 200 || upResp.StatusCode >= 300 {
		err := fmt.Errorf("agent upgrade failed (HTTP %d): %s", upResp.StatusCode, strings.TrimSpace(string(upBody)))
		addLog("Ошибка обновления: %v", err)
		result.Error = err.Error()
		return result, err
	}
	addLog("Бинарник принят агентом, выполняется атомарный перезапуск...")

	// 4. Poll /api/status up to 12s to confirm agent came back online
	newVersion := ""
	for i := 0; i < 12; i++ {
		select {
		case <-ctx.Done():
			result.Error = ctx.Err().Error()
			return result, ctx.Err()
		case <-time.After(1 * time.Second):
		}

		pAuth, pNonce, err := buildAgentTOTPHeaders(srv, secMgr)
		if err != nil {
			continue
		}
		pReq, err := http.NewRequestWithContext(ctx, http.MethodGet, agentURL+"/api/status", nil)
		if err != nil {
			continue
		}
		pReq.Header.Set("Authorization", pAuth)
		pReq.Header.Set("X-Nonce", pNonce)
		pResp, err := m.httpClient.Do(pReq)
		if err != nil {
			continue
		}
		pBytes, _ := io.ReadAll(io.LimitReader(pResp.Body, 1<<20))
		_ = pResp.Body.Close()
		if pResp.StatusCode == http.StatusOK {
			var pInfo struct {
				Version string `json:"version"`
			}
			_ = json.Unmarshal(pBytes, &pInfo)
			newVersion = pInfo.Version
			break
		}
	}

	if newVersion != "" {
		addLog("Агент успешно перезапущен! Активная версия: v%s", newVersion)
	} else {
		addLog("Команда обновления отправлена; агент завершает перезапуск.")
	}
	result.Success = true
	return result, nil
}

// UninstallAgent removes config-studio-agent from the remote server via SSH or REST API.
func (m *Manager) UninstallAgent(ctx context.Context, srvID string, opts UninstallAgentOptions, sshMgr *ssh.ClientManager, secMgr *secrets.Manager) (*UninstallAgentResult, error) {
	result := &UninstallAgentResult{
		Logs: make([]string, 0),
	}
	addLog := func(format string, a ...any) {
		result.Logs = append(result.Logs, fmt.Sprintf(format, a...))
	}

	srv, err := m.GetServer(srvID)
	if err != nil {
		return nil, fmt.Errorf("server %q not found: %w", srvID, err)
	}
	if srv.ID == "localhost" {
		return nil, fmt.Errorf("cannot uninstall agent on localhost default node")
	}

	manualCmd := "sudo /usr/local/bin/config-studio-agent -uninstall"
	if opts.RemoveConfig {
		manualCmd += " && sudo rm -f /etc/config-studio/agent.yaml"
	}

	sshCfg := srv.Connection.SSH
	if sshCfg != nil && sshCfg.Enabled && strings.TrimSpace(sshCfg.Host) != "" && sshMgr != nil {
		result.Method = "ssh"
		targetHost := strings.TrimSpace(sshCfg.Host)
		addLog("Деинсталляция агента по SSH (%s@%s:%d)...", sshCfg.User, targetHost, sshCfg.Port)

		sshReq := &ssh.Config{
			Host:       targetHost,
			Port:       sshCfg.Port,
			User:       sshCfg.User,
			IdentityID: sshCfg.Identity,
			TimeoutSec: 10,
		}
		if sshCfg.ProxyJump != "" {
			sshReq.JumpHost = &ssh.Config{Host: sshCfg.ProxyJump}
		}

		client, err := sshMgr.Dial(ctx, sshReq)
		if err != nil {
			addLog("Ошибка SSH подключения: %v", err)
			result.Error = err.Error()
			result.ManualCmd = manualCmd
			return result, err
		}
		defer client.Close()

		sudoPrefix := ""
		if opts.UseSudo && sshCfg.User != "root" {
			sudoPrefix = "sudo "
		}

		cmds := []string{
			fmt.Sprintf("if command -v systemctl >/dev/null 2>&1; then %ssystemctl stop config-studio-agent 2>/dev/null || true; %ssystemctl disable config-studio-agent 2>/dev/null || true; %srm -f /etc/systemd/system/config-studio-agent.service; %ssystemctl daemon-reload 2>/dev/null || true; fi", sudoPrefix, sudoPrefix, sudoPrefix, sudoPrefix),
			fmt.Sprintf("if command -v rc-service >/dev/null 2>&1; then %src-service config-studio-agent stop 2>/dev/null || true; %src-update del config-studio-agent default 2>/dev/null || true; %srm -f /etc/init.d/config-studio-agent; fi", sudoPrefix, sudoPrefix, sudoPrefix),
			fmt.Sprintf("%spkill -f '[c]onfig-studio-agent' || true", sudoPrefix),
			fmt.Sprintf("%srm -f /usr/local/bin/config-studio-agent /usr/local/bin/config-studio-agent.bak /usr/local/bin/.config-studio-agent.upgrade.tmp $HOME/.config-studio/bin/config-studio-agent $HOME/.config-studio/bin/config-studio-agent.bak 2>/dev/null || true", sudoPrefix),
		}
		if opts.RemoveConfig {
			cmds = append(cmds, fmt.Sprintf("%srm -f /etc/config-studio/agent.yaml $HOME/.config-studio/agent.yaml 2>/dev/null || true", sudoPrefix))
		}

		for _, cmd := range cmds {
			if _, cmdErr := runRemoteCmdWithContext(ctx, client, cmd); cmdErr != nil {
				addLog("Предупреждение при выполнении команды: %v", cmdErr)
			}
		}

		addLog("Remote Agent успешно удалён с сервера по SSH.")
		result.Success = true
		return result, nil
	}

	// Fallback to REST API self-uninstall for agent-only nodes
	if srv.Connection.Agent != nil && srv.Connection.Agent.Enabled && strings.TrimSpace(srv.Connection.Agent.URL) != "" {
		result.Method = "rest"
		agentURL := strings.TrimRight(strings.TrimSpace(srv.Connection.Agent.URL), "/")
		addLog("Деинсталляция агента через REST API (%s/api/agent/uninstall)...", agentURL)

		authHeader, nonce, err := buildAgentTOTPHeaders(srv, secMgr)
		if err != nil {
			result.Error = err.Error()
			result.ManualCmd = manualCmd
			return result, err
		}

		bodyBytes, _ := json.Marshal(map[string]bool{"removeConfig": opts.RemoveConfig})
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, agentURL+"/api/agent/uninstall", bytes.NewReader(bodyBytes))
		if err != nil {
			result.Error = err.Error()
			result.ManualCmd = manualCmd
			return result, err
		}
		req.Header.Set("Authorization", authHeader)
		req.Header.Set("X-Nonce", nonce)
		req.Header.Set("Content-Type", "application/json")

		resp, err := m.httpClient.Do(req)
		if err != nil {
			addLog("Ошибка связи с агентом: %v", err)
			result.Error = err.Error()
			result.ManualCmd = manualCmd
			return result, err
		}
		respBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
		_ = resp.Body.Close()

		if resp.StatusCode == http.StatusNotFound {
			result.Unsupported = true
			result.ManualCmd = manualCmd
			result.Error = "Установленная версия агента не поддерживает удалённое удаление через REST API (требуется v2.3.27+)"
			addLog("%s", result.Error)
			return result, nil
		}
		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			result.Error = fmt.Sprintf("agent uninstall returned HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(respBytes)))
			result.ManualCmd = manualCmd
			addLog("Ошибка: %s", result.Error)
			return result, fmt.Errorf("%s", result.Error)
		}

		addLog("Агент подтвердил деинсталляцию и завершает работу.")
		result.Success = true
		return result, nil
	}

	return nil, fmt.Errorf("neither SSH nor Remote Agent URL is configured for server %q", srv.Name)
}
