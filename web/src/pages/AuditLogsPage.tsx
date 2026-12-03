import { useEffect, useState } from 'react';
import { ShieldCheck, Search } from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge, Button, Card, EmptyState, SelectField, Skeleton, TextField, useToast } from '../components/customs';
import type { AuditLogDto, PagedResult } from '../types';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [entityFilter, setEntityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadLogs = (targetPage = page) => {
    setLoading(true);
    const params: Record<string, string | number> = { page: targetPage, pageSize: 25 };
    if (entityFilter) params.entityName = entityFilter;
    if (search.trim()) params.search = search.trim();

    apiClient.get<PagedResult<AuditLogDto>>('/audit-logs', { params })
      .then((res) => {
        setLogs(res.data.items);
        setTotalPages(Math.max(1, res.data.totalPages));
      })
      .catch(() => showToast('Failed to load audit logs.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLogs(page);
  }, [page, entityFilter]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={22} color="var(--primary)" /> Security & Operations Audit Trail
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Immutable event log across authentication, orders, dispatch assignments, and POD uploads
        </p>
      </div>

      <Card style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 240px' }}>
          <TextField
            label="Search Action or Details"
            value={search}
            onChangeText={setSearch}
            placeholder="e.g. Delivery.Assigned or ORD-"
            leftIcon={<Search size={15} />}
          />
        </div>
        <div style={{ minWidth: '180px' }}>
          <SelectField
            label="Entity Type"
            value={entityFilter}
            onChange={(val) => { setPage(1); setEntityFilter(val); }}
            options={[
              { label: 'All Entities', value: '' },
              { label: 'Order', value: 'Order' },
              { label: 'Delivery', value: 'Delivery' },
              { label: 'User', value: 'User' },
            ]}
          />
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <Button onPress={() => { setPage(1); loadLogs(1); }}>Apply</Button>
        </div>
      </Card>

      <Card className="table-wrap">
        {loading ? (
          <Skeleton rows={6} />
        ) : logs.length === 0 ? (
          <EmptyState title="No Audit Events" description="Administrative and logistics actions will appear here as they occur." />
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Timestamp (UTC)</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Actor</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(log.createdAtUtc).toLocaleString()}
                    </td>
                    <td>
                      <Badge
                        label={log.action}
                        variant={log.action.includes('Failed') ? 'danger' : log.action.includes('Login') ? 'info' : 'success'}
                      />
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                      {log.entityName}
                      {log.entityId ? ` (${log.entityId.slice(0, 8)})` : ''}
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>{log.userEmail || 'System'}</td>
                    <td style={{ fontSize: '0.82rem', maxWidth: '340px' }}>{log.details || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Page {page} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button size="sm" variant="secondary" disabled={page <= 1} onPress={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button size="sm" variant="secondary" disabled={page >= totalPages} onPress={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
