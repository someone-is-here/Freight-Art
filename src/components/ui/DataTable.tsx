import React from 'react';

export interface Column<T> {
  header: string;
  minWidth?: string;
  align?: 'left' | 'right' | 'center';
  onHeaderClick?: () => void;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T extends { id: number }> {
  title: string;
  data: T[];
  columns: Column<T>[];
  emptyMessage?: string;
  headerActions?: React.ReactNode;
}

export function DataTable<T extends { id: number }>({
  title,
  data,
  columns,
  emptyMessage = 'No records found.',
  headerActions,
}: DataTableProps<T>) {
  return (
    <section style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', padding: '20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <h2 style={{ fontSize: '1.2rem', margin: 0, textAlign: 'left' }}>
          {title} ({data.length})
        </h2>

        {headerActions && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {headerActions}
          </div>
        )}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #334155', color: '#94a3b8', fontSize: '0.8rem', textTransform: 'uppercase' }}>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    padding: '14px 7px',
                    minWidth: col.minWidth,
                    textAlign: col.align || 'left',
                    whiteSpace: 'nowrap',
                    cursor: col.onHeaderClick ? 'pointer' : 'default',
                  }}
                  onClick={col.onHeaderClick}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr key={row.id} style={{ borderBottom: '1px solid #334155' }}>
                  {columns.map((col, idx) => (
                    <td
                      key={idx}
                      style={{
                        padding: '14px 7px',
                        textAlign: col.align || 'left',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}