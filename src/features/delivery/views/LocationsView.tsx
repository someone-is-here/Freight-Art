import React, { useState, useMemo } from 'react';
import { type Location } from '../types/delivery.types';
import { DataTable, type Column } from '../../../components/ui/DataTable';

import { deliveryAPI } from '../api/delivery.api';

interface LocationsViewProps {
  locations: Location[];
  onRefresh: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const fieldStyle: React.CSSProperties = {
  padding: '10px 12px',
  background: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '6px',
  color: '#f8fafc',
  fontSize: '0.9rem',
  width: '100%',
  height: '40px',
  boxSizing: 'border-box',
};

export const LocationsView: React.FC<LocationsViewProps> = ({ locations, onRefresh, onNotify }) => {
  // Create state
  const [name, setName] = useState('');
  const [locationType, setLocationType] = useState<'FACTORY' | 'WAREHOUSE' | 'STORE'>('FACTORY');
  const [address, setAddress] = useState('');

  // Inline Edit state
  const [sortAsc, setSortAsc] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Location>>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const sortedLocations = useMemo(() => {
    return [...locations].sort((a, b) => (sortAsc ? a.id - b.id : b.id - a.id));
  }, [locations, sortAsc]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await deliveryAPI.createLocation({ name, location_type: locationType, address });
      setName('');
      setAddress('');
      onNotify('success', `Created location "${name}"`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleUpdate = async (id: number) => {
    try {
      await deliveryAPI.updateLocation(id, editForm);
      setEditingId(null);
      onNotify('success', `Updated location #${id}`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleDelete = async (loc: Location) => {
    if (!window.confirm(`Delete "${loc.name}"?`)) return;
    try {
      await deliveryAPI.deleteLocation(loc.id);
      onNotify('success', `Deleted "${loc.name}"`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const res = await deliveryAPI.uploadLocationsExcel(file);
      onNotify('success', res.message);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const columns: Column<Location>[] = [
    {
      header: `ID ${sortAsc ? '▲' : '▼'}`,
      onHeaderClick: () => setSortAsc(!sortAsc),
      render: (row) => (
        <span
          style={{ color: '#64748b', fontWeight: 600 }}
          title="Click table header or ID to toggle sort"
        >
          #{row.id}
        </span>
      ),
    },
    {
      header: 'Type',
      render: (row) =>
        editingId === row.id ? (
          <select
            style={fieldStyle}
            value={editForm.location_type}
            onChange={(e) => setEditForm({ ...editForm, location_type: e.target.value as any })}
          >
            <option value="FACTORY">🏭 Factory</option>
            <option value="WAREHOUSE">🏢 Regional Warehouse</option>
            <option value="STORE">🏪 Store</option>
          </select>
        ) : (
          <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              padding: '4px 10px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 600,
              background: '#183d52',
              color: '#38bdf8',
            }}>
            {row.icon} {row.location_type}
          </span>
        ),
    },
    {
      header: 'Name',
      minWidth: '160px',
      render: (row) =>
        editingId === row.id ? (
          <input style={fieldStyle} value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
        ) : (
          <strong>{row.name}</strong>
        ),
    },
    {
      header: 'Address',
      minWidth: '220px',
      render: (row) =>
        editingId === row.id ? (
          <input style={fieldStyle} value={editForm.address || ''} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
        ) : (
          <span style={{ color: '#94a3b8' }}>{row.address}</span>
        ),
    },
    {
      header: 'Actions',
      align: 'right',
      render: (row) =>
        editingId === row.id ? (
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button onClick={() => handleUpdate(row.id)} style={{ padding: '5px 10px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Save</button>
            <button onClick={() => setEditingId(null)} style={{ padding: '5px 10px', background: '#475569', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
          </div>
        ) : (
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button onClick={() => { setEditingId(row.id); setEditForm(row); }} style={{ padding: '5px 10px', background: 'rgba(59,130,246,0.15)', color: '#93c5fd', border: '1px solid #3b82f6', borderRadius: '4px', cursor: 'pointer' }}>Edit</button>
            <button onClick={() => handleDelete(row)} style={{ padding: '5px 10px', background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid #ef4444', borderRadius: '4px', cursor: 'pointer' }}>Delete</button>
          </div>
        ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* CREATION CARD */}
      <form
        onSubmit={handleCreate}
        style={{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '20px',
            display: 'grid',
            gridTemplateColumns: '1.2fr 1fr 1.8fr auto',
            gap: '14px',
            alignItems: 'end',
        }}
        >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="loc-name" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Location Name
            </label>
            <input
            id="loc-name"
            type="text"
            placeholder="e.g. Minsk Dairy Plant"
            value={name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
            required
            style={fieldStyle}
            />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="loc-type" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Location Type
            </label>
            <select
            id="loc-type"
            value={locationType}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                setLocationType(e.target.value as 'FACTORY' | 'WAREHOUSE' | 'STORE')
            }
            style={fieldStyle}
            >
            <option value="FACTORY">🏭 Factory</option>
            <option value="WAREHOUSE">🏢 Regional Warehouse</option>
            <option value="STORE">🏪 Store</option>
            </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="loc-address" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Address
            </label>
            <input
            id="loc-address"
            type="text"
            placeholder="e.g. Pritytskogo St. 42, Minsk"
            value={address}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAddress(e.target.value)}
            required
            style={fieldStyle}
            />
        </div>

        <button
            type="submit"
            style={{
            padding: '10px 20px',
            background: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 600,
            cursor: 'pointer',
            height: '40px',
            whiteSpace: 'nowrap',
            }}
        >
            + Add Location
        </button>
        </form>

      {/* DISPLAY & EDIT TABLE */}
      <DataTable
        title="Supply Chain Locations"
        data={sortedLocations}
        columns={columns}
        emptyMessage="No supply chain locations added yet."
        headerActions={
          <>
            <a
              href={deliveryAPI.getLocationsTemplateUrl()}
              download
              style={{
                padding: '8px 14px',
                background: '#0f172a',
                color: '#93c5fd',
                border: '1px solid #334155',
                borderRadius: '6px',
                textDecoration: 'none',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              📥 Download .xlsx Template
            </a>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xlsm"
              onChange={handleExcelUpload}
              style={{ display: 'none' }}
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              style={{
                padding: '8px 14px',
                background: '#16a34a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                cursor: uploading ? 'wait' : 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              {uploading ? 'Uploading...' : '📤 Upload Excel (.xlsx)'}
            </button>
          </>
        }
      />

    </div>
  );
};

export default LocationsView;
