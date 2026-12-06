import { api, setRemoteEndpoint } from '../api';
import { sshHostService } from '../sshHosts';
import { SSHHost } from '../../types';

export function createFsBridge() {
  return {
    fs: {
      batchRead: async (req: {
        root?: string;
        paths?: string[];
        patterns?: string[];
        pattern?: string;
        maxFiles?: number;
        maxSizeBytes?: number;
      }) => api.batchReadFiles(req),
      readFile: async (path: string, root?: string) => {
        const res = await api.getFile(path, root);
        return res.content;
      },
    },
    batchReadFiles: async (req: {
      root?: string;
      paths?: string[];
      patterns?: string[];
      pattern?: string;
      maxFiles?: number;
      maxSizeBytes?: number;
    }) => api.batchReadFiles(req),
    sftpBatchRead: async (req: Parameters<typeof api.sftpBatchRead>[0]) => api.sftpBatchRead(req),

    openTerminal: (host?: any) => {
      window.dispatchEvent(new CustomEvent('cs:open-ssh-terminal', { detail: host }));
    },

    openSftp: (host?: any) => {
      window.dispatchEvent(new CustomEvent('cs:open-sftp-host', { detail: host }));
    },

    ssh: {
      list: () => sshHostService.list(),
      get: (id: string) => sshHostService.get(id),
      save: (host: SSHHost) => sshHostService.save(host),
      delete: (id: string) => sshHostService.delete(id),
      getLastActiveHostId: () => sshHostService.getLastActiveHostId(),
      setLastActiveHostId: (id: string) => sshHostService.setLastActiveHostId(id),
      getLastSftpPath: (hostId: string) => sshHostService.getLastSftpPath(hostId),
      setLastSftpPath: (hostId: string, path: string) => sshHostService.setLastSftpPath(hostId, path),
      subscribe: (cb: (hosts: SSHHost[]) => void) => sshHostService.subscribe(cb),
      reload: () => sshHostService.reload(),
      exportOpenSSH: () => sshHostService.exportOpenSSH(),
      importOpenSSH: (content: string) => sshHostService.importOpenSSH(content),
      exportPortableSecrets: (passphrase: string) => sshHostService.exportPortableSecrets(passphrase),
      importPortableSecrets: (file: Blob, passphrase: string) => sshHostService.importPortableSecrets(file, passphrase),
    },

    setRemoteEndpoint: (url: string | null, token?: string) => {
      setRemoteEndpoint(url, token);
    },
  };
}
