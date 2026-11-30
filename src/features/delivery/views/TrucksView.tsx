import React, { useState, useMemo } from 'react';
import { DataTable, type Column } from '../../../components/ui/DataTable';
import { type Truck } from '../types/delivery.types';
import { deliveryAPI } from '../api/delivery.api';

interface TrucksViewProps {
  trucks: Truck[];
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

const inlineInputStyle: React.CSSProperties = {
  padding: '6px 8px',
  background: '#0f172a',
  border: '1px solid #3b82f6',
  borderRadius: '4px',
  color: '#f8fafc',
  fontSize: '0.85rem',
  width: '100%',
  boxSizing: 'border-box',
};

export const TrucksView: React.FC<TrucksViewProps> = ({
  trucks,
  onRefresh,
  onNotify,
}) => {
  // --- CREATE FORM STATE ---
  const [licensePlate, setLicensePlate] = useState('');
  const [modelName, setModelName] = useState('');
  const [maxWeightKg, setMaxWeightKg] = useState('');
  const [maxVolumeM3, setMaxVolumeM3] = useState('');

  // --- TABLE SORT & INLINE EDIT STATE ---
  const [sortAsc, setSortAsc] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<Truck>>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const sortedTrucks = useMemo(() => {
    return [...trucks].sort((a, b) => (sortAsc ? a.id - b.id : b.id - a.id));
  }, [trucks, sortAsc]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await deliveryAPI.createTruck({
        license_plate: licensePlate.trim(),
        model_name: modelName.trim(),
        max_weight_kg: maxWeightKg,
        max_volume_m3: maxVolumeM3,
      });

      setLicensePlate('');
      setModelName('');
      setMaxWeightKg('');
      setMaxVolumeM3('');
      onNotify('success', `Registered truck "${modelName} (${licensePlate})"`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleUpdate = async (id: number) => {
    try {
      const normalize = (val?: string) =>
        val != null ? String(val).replace(',', '.') : undefined;

      await deliveryAPI.updateTruck(id, {
        license_plate: editForm.license_plate,
        model_name: editForm.model_name,
        max_weight_kg: normalize(editForm.max_weight_kg),
        max_volume_m3: normalize(editForm.max_volume_m3),
      });

      setEditingId(null);
      onNotify('success', `Updated truck "${editForm.license_plate}"`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleDelete = async (truck: Truck) => {
    if (!window.confirm(`Delete truck "${truck.model_name} (${truck.license_plate})"?`)) return;
    try {
      await deliveryAPI.deleteTruck(truck.id);
      onNotify('success', `Deleted truck "${truck.license_plate}"`);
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
      const res = await deliveryAPI.uploadTrucksExcel(file);
      onNotify('success', res.message);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const columns: Column<Truck>[] = [
    {
      header: `ID ${sortAsc ? '▲' : '▼'}`,
      onHeaderClick: () => setSortAsc(!sortAsc),
      render: (row) => (
        <span style={{ color: '#64748b', fontWeight: 600 }}>#{row.id}</span>
      ),
    },
    {
      header: 'License Plate',
      minWidth: '140px',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={inlineInputStyle}
            value={editForm.license_plate || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setEditForm({ ...editForm, license_plate: e.target.value })
            }
          />
        ) : (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '6px',
              background: '#0f172a',
              border: '1px solid #334155',
              color: '#38bdf8',
              fontFamily: 'monospace',
              fontWeight: 700,
              fontSize: '0.85rem',
            }}
          >
            🚛 {row.license_plate}
          </span>
        ),
    },
    {
      header: 'Make / Model',
      minWidth: '180px',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={inlineInputStyle}
            value={editForm.model_name || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setEditForm({ ...editForm, model_name: e.target.value })
            }
          />
        ) : (
          <strong>{row.model_name}</strong>
        ),
    },
    {
      header: 'Max Payload (kg)',
      align: 'right',
      minWidth: '140px',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={{ ...inlineInputStyle, textAlign: 'right' }}
            type="number"
            step="0.01"
            value={editForm.max_weight_kg || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setEditForm({ ...editForm, max_weight_kg: e.target.value })
            }
          />
        ) : (
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{row.max_weight_kg}</span>
        ),
    },
    {
      header: 'Cargo Volume (m³)',
      align: 'right',
      minWidth: '140px',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={{ ...inlineInputStyle, textAlign: 'right' }}
            type="number"
            step="0.01"
            value={editForm.max_volume_m3 || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setEditForm({ ...editForm, max_volume_m3: e.target.value })
            }
          />
        ) : (
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{row.max_volume_m3}</span>
        ),
    },
    {
      header: 'Actions',
      align: 'right',
      render: (row) =>
        editingId === row.id ? (
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => handleUpdate(row.id)}
              style={{
                padding: '5px 10px',
                background: '#16a34a',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.8rem',
              }}
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              style={{
                padding: '5px 10px',
                background: '#475569',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.8rem',
              }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => {
                setEditingId(row.id);
                setEditForm({ ...row });
              }}
              style={{
                padding: '5px 10px',
                background: 'rgba(59, 130, 246, 0.15)',
                color: '#93c5fd',
                border: '1px solid #3b82f6',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.8rem',
              }}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleDelete(row)}
              style={{
                padding: '5px 10px',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#fca5a5',
                border: '1px solid #ef4444',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.8rem',
              }}
            >
              Delete
            </button>
          </div>
        ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* CREATION FORM */}
      <form
        onSubmit={handleCreate}
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '12px',
          padding: '20px',
          display: 'grid',
          gridTemplateColumns: '1fr 1.4fr 1fr 1fr auto',
          gap: '14px',
          alignItems: 'end',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
          <label htmlFor="tr-plate" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            License Plate
          </label>
          <input
            id="tr-plate"
            type="text"
            placeholder="e.g. 4582 IK-7"
            value={licensePlate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLicensePlate(e.target.value)}
            required
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
          <label htmlFor="tr-model" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Make / Model
          </label>
          <input
            id="tr-model"
            type="text"
            placeholder="e.g. MAZ-5440 / Volvo FH"
            value={modelName}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setModelName(e.target.value)}
            required
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
          <label htmlFor="tr-weight" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Max Payload (kg)
          </label>
          <input
            id="tr-weight"
            type="number"
            step="0.01"
            min="1"
            placeholder="e.g. 20000"
            value={maxWeightKg}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setMaxWeightKg(e.target.value.replace(',', '.'))
            }
            required
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
          <label htmlFor="tr-volume" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Cargo Volume (m³)
          </label>
          <input
            id="tr-volume"
            type="number"
            step="0.01"
            min="0.1"
            placeholder="e.g. 82.00"
            value={maxVolumeM3}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setMaxVolumeM3(e.target.value.replace(',', '.'))
            }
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
          + Add Truck
        </button>
      </form>

      {/* DISPLAY & EDIT TABLE */}
      <DataTable
        title="Fleet Trucks"
        data={sortedTrucks}
        columns={columns}
        emptyMessage="No trucks registered in the fleet yet."
        headerActions={
          <>
            <a
              href={deliveryAPI.getTrucksTemplateUrl()}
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

export default TrucksView;