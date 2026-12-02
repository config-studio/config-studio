import { describe, it, expect } from 'vitest';
import { sanitizeBaseName, joinSafePath, resolveSafeParentDir } from '../pathSecurity';

describe('pathSecurity', () => {
  it('sanitizes normal and traversal filenames', () => {
    expect(sanitizeBaseName('file.txt')).toBe('file.txt');
    expect(sanitizeBaseName('  spaced.json  ')).toBe('spaced.json');
    expect(sanitizeBaseName('../../evil.txt')).toBe('evil.txt');
    expect(sanitizeBaseName('..\\..\\windows.txt')).toBe('windows.txt');
    expect(sanitizeBaseName('/etc/passwd')).toBe('passwd');
    expect(sanitizeBaseName('nested/dir/target.conf')).toBe('target.conf');
  });

  it('throws on invalid names', () => {
    expect(() => sanitizeBaseName('')).toThrow(/не может быть пустым/);
    expect(() => sanitizeBaseName('.')).toThrow(/Недопустимое имя/);
    expect(() => sanitizeBaseName('..')).toThrow(/Недопустимое имя/);
    expect(() => sanitizeBaseName('../..')).toThrow(/Недопустимое имя/);
    expect(() => sanitizeBaseName('\0')).toThrow(/не может быть пустым|Недопустимое имя/);
  });

  it('joins paths safely and resolves parent directories', () => {
    expect(joinSafePath('/etc', 'nginx.conf')).toBe('/etc/nginx.conf');
    expect(joinSafePath('/etc/', 'nginx.conf')).toBe('/etc/nginx.conf');
    expect(joinSafePath('/var/log', '../../root.sh')).toBe('/var/log/root.sh');
    expect(joinSafePath('', 'app.yaml')).toBe('/app.yaml');

    expect(resolveSafeParentDir('/etc/nginx', false)).toBe('/etc');
    expect(resolveSafeParentDir('/etc', false)).toBe('/');
    expect(resolveSafeParentDir('/', false)).toBe('/');

    expect(resolveSafeParentDir('configs/app', true)).toBe('configs');
    expect(resolveSafeParentDir('configs', true)).toBe('');
    expect(resolveSafeParentDir('', true)).toBe('');

    expect(resolveSafeParentDir('configs\\app', true)).toBe('configs');
    expect(resolveSafeParentDir('configs\\app\\sub', true)).toBe('configs/app');
    expect(joinSafePath('configs\\nested', 'service.conf')).toBe('configs/nested/service.conf');
  });
});
