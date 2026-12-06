import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AuditEvent } from '../../types';
import { OutputTab } from './OutputTab';

interface AuditDockTabProps {
  isActive: boolean;
  refreshTick: number;
  emptyText: string;
}

export const AuditDockTab: React.FC<AuditDockTabProps> = ({
  isActive,
  refreshTick,
  emptyText,
}) => {
  const [recentAudit, setRecentAudit] = useState<AuditEvent[]>([]);
  const [auditCategory, setAuditCategory] = useState<string>('');

  const loadRecentAudit = async (category = auditCategory) => {
    try {
      const res = await api.getAuditLogs({ limit: 40, category: category || undefined });
      setRecentAudit(res.events || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isActive) {
      loadRecentAudit();
    }
  }, [isActive, refreshTick]);

  return (
    <OutputTab
      recentAudit={recentAudit}
      auditCategory={auditCategory}
      onCategoryChange={(cat) => {
        setAuditCategory(cat);
        loadRecentAudit(cat);
      }}
      emptyText={emptyText}
    />
  );
};
