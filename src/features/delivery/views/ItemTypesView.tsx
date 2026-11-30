import React, { useState, useMemo } from 'react';
import { DataTable, type Column } from '../../../components/ui/DataTable';
import { type ItemType } from '../types/delivery.types';
import { deliveryAPI } from '../api/delivery.api';
import { LOGISTICS_ICONS, PRODUCT_ICONS, getIconLabel } from '../../../constants/icons';

interface ItemTypesViewProps {
  itemTypes: ItemType[];
  onRefresh: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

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

const fieldStyle: React.CSSProperties = {
  padding: '10px 12px',
  background: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '6px',
  color: '#f8fafc',
  fontSize: '0.9rem',
  width: '100%',
  boxSizing: 'border-box'
};

export const ItemTypesView: React.FC<ItemTypesViewProps> = ({
  itemTypes,
  onRefresh,
  onNotify,
}) => {
  // --- CREATE FORM STATE ---
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [isContainer, setIsContainer] = useState(true);
  const [icon, setIcon] = useState(PRODUCT_ICONS[0].emoji);
  const [weightKg, setWeightKg] = useState('');
  const [volumeM3, setVolumeM3] = useState('');
  const [maxLoadWeightKg, setMaxLoadWeightKg] = useState('');
  const [maxInnerVolumeM3, setMaxInnerVolumeM3] = useState('');

  // --- TABLE SORT & INLINE EDIT STATE ---
  const [sortAsc, setSortAsc] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<ItemType>>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const sortedItemTypes = useMemo(() => {
    return [...itemTypes].sort((a, b) => (sortAsc ? a.id - b.id : b.id - a.id));
  }, [itemTypes, sortAsc]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await deliveryAPI.createItemType({
        name,
        sku,
        icon,
        is_container: isContainer,
        weight_kg: weightKg,
        volume_m3: volumeM3,
        max_load_weight_kg: isContainer ? maxLoadWeightKg : null,
        max_inner_volume_m3: isContainer ? maxInnerVolumeM3 : null,
      });

      setName('');
      setSku('');
      setWeightKg('');
      setVolumeM3('');
      setMaxLoadWeightKg('');
      setMaxInnerVolumeM3('');
      onNotify('success', `Created "${name}"`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleUpdate = async (id: number) => {
    try {
      const normalize = (val?: string | null) =>
        val != null ? String(val).replace(',', '.') : null;

      await deliveryAPI.updateItemType(id, {
        name: editForm.name,
        sku: editForm.sku,
        icon: editForm.icon,
        is_container: editForm.is_container,
        weight_kg: normalize(editForm.weight_kg) || undefined,
        volume_m3: normalize(editForm.volume_m3) || undefined,
        max_load_weight_kg: editForm.is_container ? normalize(editForm.max_load_weight_kg) : null,
        max_inner_volume_m3: editForm.is_container ? normalize(editForm.max_inner_volume_m3) : null,
      });

      setEditingId(null);
      onNotify('success', `Updated "${editForm.name}"`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleDelete = async (item: ItemType) => {
    if (!window.confirm(`Delete "${item.name}" (${item.sku})?`)) return;
    try {
      await deliveryAPI.deleteItemType(item.id);
      onNotify('success', `Deleted "${item.name}"`);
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
      const res = await deliveryAPI.uploadItemTypesExcel(file);
      onNotify('success', res.message);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };


  const createIcons = isContainer ? LOGISTICS_ICONS : PRODUCT_ICONS;

  const columns: Column<ItemType>[] = [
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
      header: 'Type / Icon',
      // minWidth: '175px',
      render: (row) => {
        const isEditing = editingId === row.id;
        const activeIcons = editForm.is_container ? LOGISTICS_ICONS : PRODUCT_ICONS;

        if (isEditing) {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <select
                style={inlineInputStyle}
                value={editForm.icon || (editForm.is_container ? '📦' : '🥛')}
                onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })}
              >
                {activeIcons.map((ic) => (
                  <option key={ic.emoji} value={ic.emoji}>
                    {ic.emoji} {ic.label}
                  </option>
                ))}
              </select>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                <input
                  type="checkbox"
                  checked={!!editForm.is_container}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEditForm({
                      ...editForm,
                      is_container: checked,
                      icon: checked ? LOGISTICS_ICONS[0].emoji : PRODUCT_ICONS[0].emoji,
                    });
                  }}
                />
                Container
              </label>
            </div>
          );
        }

        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              whiteSpace: 'nowrap',
              padding: '4px 10px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 600,
              background: row.is_container ? 'rgba(56, 189, 248, 0.15)' : 'rgba(168, 85, 247, 0.15)',
              color: row.is_container ? '#38bdf8' : '#c084fc',
            }}
          >
            {row.icon || (row.is_container ? '📦' : '🥛')}{' '}
            {getIconLabel(row.icon, row.is_container)}
          </span>
        );
      },
    },
    {
      header: 'Name',
      // minWidth: '150px',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={inlineInputStyle}
            value={editForm.name || ''}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
        ) : (
          <strong>{row.name}</strong>
        ),
    },
    {
      header: 'SKU',
      // minWidth: '140px',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={inlineInputStyle}
            value={editForm.sku || ''}
            onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })}
          />
        ) : (
          <span style={{ color: '#94a3b8', fontFamily: 'monospace' }}>{row.sku}</span>
        ),
    },
    {
      header: 'Unit Weight (kg)',
      align: 'right',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={inlineInputStyle}
            type="number"
            step="0.001"
            value={editForm.weight_kg || ''}
            onChange={(e) => setEditForm({ ...editForm, weight_kg: e.target.value })}
          />
        ) : (
          row.weight_kg
        ),
    },
    {
      header: 'Outer Vol (m³)',
      align: 'right',
      render: (row) =>
        editingId === row.id ? (
          <input
            style={inlineInputStyle}
            type="number"
            step="0.0001"
            value={editForm.volume_m3 || ''}
            onChange={(e) => setEditForm({ ...editForm, volume_m3: e.target.value })}
          />
        ) : (
          row.volume_m3
        ),
    },
    {
      header: 'Max Load (kg)',
      align: 'right',
      render: (row) =>
        editingId === row.id ? (
          editForm.is_container ? (
            <input
              style={inlineInputStyle}
              type="number"
              step="0.001"
              value={editForm.max_load_weight_kg || ''}
              onChange={(e) => setEditForm({ ...editForm, max_load_weight_kg: e.target.value })}
            />
          ) : (
            '—'
          )
        ) : row.is_container ? (
          row.max_load_weight_kg
        ) : (
          '—'
        ),
    },
    {
      header: 'Max Inner Vol (m³)',
      align: 'right',
      render: (row) =>
        editingId === row.id ? (
          editForm.is_container ? (
            <input
              style={inlineInputStyle}
              type="number"
              step="0.0001"
              value={editForm.max_inner_volume_m3 || ''}
              onChange={(e) => setEditForm({ ...editForm, max_inner_volume_m3: e.target.value })}
            />
          ) : (
            '—'
          )
        ) : row.is_container ? (
          row.max_inner_volume_m3
        ) : (
          '—'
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
          alignItems: 'end',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label htmlFor="it-name" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Name
          </label>
          <input
            id="it-name"
            type="text"
            placeholder="e.g. Milk 1L, Euro Pallet"
            value={name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
            required
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label htmlFor="it-sku" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            SKU
          </label>
          <input
            id="it-sku"
            type="text"
            placeholder="e.g. MILK-001"
            value={sku}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSku(e.target.value)}
            required
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label htmlFor="it-icon" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Icon
          </label>
          <select
            id="it-icon"
            value={icon}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setIcon(e.target.value)}
            style={fieldStyle}
          >
            {createIcons.map((ic) => (
              <option key={ic.emoji} value={ic.emoji}>
                {ic.emoji} {ic.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label htmlFor="it-weight" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Unit Weight (kg)
          </label>
          <input
            id="it-weight"
            type="number"
            step="0.001"
            placeholder="e.g. 1.050"
            value={weightKg}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setWeightKg(e.target.value.replace(',', '.'))
            }
            required
            style={fieldStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label htmlFor="it-volume" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
            Outer Volume (m³)
          </label>
          <input
            id="it-volume"
            type="number"
            step="0.0001"
            placeholder="e.g. 0.0011"
            value={volumeM3}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setVolumeM3(e.target.value.replace(',', '.'))
            }
            required
            style={fieldStyle}
          />
        </div>


        <label
            style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            height: '40px',
            padding: '0 12px',
            background: '#0f172a',
            border: `1px solid ${isContainer ? '#3b82f6' : '#334155'}`,
            borderRadius: '6px',
            color: '#e2e8f0',
            cursor: 'pointer',
            fontSize: '0.85rem',
            fontWeight: 500,
            userSelect: 'none',
            overflow: 'hidden',
            }}>
            <input
            type="checkbox"
            checked={isContainer}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const checked = e.target.checked;
                setIsContainer(checked);
                setIcon(checked ? LOGISTICS_ICONS[0].emoji : PRODUCT_ICONS[0].emoji);
            }}
            style={{ width: '16px', height: '16px', margin: 0, flexShrink: 0, accentColor: '#3b82f6' }}
            />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Container Item</span>
        </label> 

       
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', visibility: isContainer ? 'visible' : 'hidden' }}>
              <label htmlFor="it-max-weight" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Max Load Weight (kg)
              </label>
              <input
                id="it-max-weight"
                type="number"
                step="0.001"
                placeholder="Must be < unit weight"
                value={maxLoadWeightKg}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setMaxLoadWeightKg(e.target.value.replace(',', '.'))
                }
                required
                disabled={!isContainer}
                style={fieldStyle}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', visibility: isContainer ? 'visible' : 'hidden' }}>
              <label htmlFor="it-max-volume" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Max Inner Volume (m³)
              </label>
              <input
                id="it-max-volume"
                type="number"
                step="0.0001"
                placeholder="Must be < outer volume"
                value={maxInnerVolumeM3}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setMaxInnerVolumeM3(e.target.value.replace(',', '.'))
                }
                required
                disabled={!isContainer}
                style={fieldStyle}
              />
            </div>
         

        <button
          type="submit"
          style={{
            gridColumn: '-2 / -1',
            padding: '10px 18px',
            background: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 600,
            cursor: 'pointer',
            height: '40px',
          }}
        >
          + Create Item Type
        </button>
      </form>

      {/* DISPLAY & EDIT TABLE */}
      <DataTable
        title="Item & Container Catalog"
        data={sortedItemTypes}
        columns={columns}
        emptyMessage="No item or container types defined yet."
        headerActions={
          <>
            <a
              href={deliveryAPI.getItemTypesTemplateUrl()}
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
              }}>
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

export default ItemTypesView;