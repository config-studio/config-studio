import { describe, it, expect } from 'vitest';
import { evaluatePermissionsRisk, getPermissionMeta } from '../permissionPolicy';

describe('permissionPolicy', () => {
  it('classifies known safe, medium, and critical permissions', () => {
    expect(getPermissionMeta('fs:read', 'en').risk).toBe('low');
    expect(getPermissionMeta('fs:write', 'en').risk).toBe('medium');
    expect(getPermissionMeta('ui:panel', 'en').risk).toBe('safe');
    expect(getPermissionMeta('shell.exec', 'en').risk).toBe('critical');
    expect(getPermissionMeta('service:servers', 'en').risk).toBe('medium');
  });

  it('marks unknown permissions as critical and unknown', () => {
    const res = evaluatePermissionsRisk(['ui:toolbar-button', 'magic.root'], 'en');
    expect(res.hasCritical).toBe(true);
    expect(res.hasUnknown).toBe(true);
    expect(res.metas).toHaveLength(2);
    expect(res.metas[1].isUnknown).toBe(true);
  });
});
