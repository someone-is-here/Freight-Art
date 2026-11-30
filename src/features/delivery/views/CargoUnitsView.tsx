import React, { useState, useMemo } from 'react';
import { type CargoUnit, type ItemType, type Location } from '../types/delivery.types';
import { deliveryAPI } from '../api/delivery.api';

interface CargoUnitsViewProps {
  cargoUnits: CargoUnit[];
  itemTypes: ItemType[];
  itemTypesMap: Record<number, ItemType>;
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

export const CargoUnitsView: React.FC<CargoUnitsViewProps> = ({
  cargoUnits,
  itemTypes,
  itemTypesMap,
  locations,
  onRefresh,
  onNotify,
}) => {
  // --- CREATE CARGO UNIT STATE ---
  const [itemTypeId, setItemTypeId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [locationId, setLocationId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [barcode, setBarcode] = useState('');

  // --- PACKING STATE ---
  const [childUnitId, setChildUnitId] = useState('');
  const [parentContainerId, setParentContainerId] = useState('');

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

    // Inside CargoUnitsView component:
  const selectedCreateItemType = useMemo(
    () => (itemTypeId ? itemTypesMap[Number(itemTypeId)] : null),
    [itemTypeId, itemTypesMap]
  );
  const isCreatingContainer = Boolean(selectedCreateItemType?.is_container);
  const [inspectedShipmentId, setInspectedShipmentId] = useState<number | null>(null);

  const locationsMap = useMemo(
    () => locations.reduce((acc, loc) => ({ ...acc, [loc.id]: loc }), {} as Record<number, Location>),
    [locations]
  );

  // --- LOCATION FILTER STATE ---
  const [selectedLocationId, setSelectedLocationId] = useState<string>('ALL');

  // Sync Initial Location whenever Active Facility Scope changes
  React.useEffect(() => {
    if (selectedLocationId !== 'ALL' && selectedLocationId !== 'UNASSIGNED') {
      setLocationId(selectedLocationId);
    } else {
      setLocationId('');
    }
    setChildUnitId('');
    setParentContainerId('');
  }, [selectedLocationId]);

  const effectiveLocationId = locationId || selectedLocationId;

    // Tree display
  const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());

  const toggleNodeCollapse = (unitId: number) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  const expandAllNodes = () => setCollapsedIds(new Set());

  const collapseAllNodes = () => {
    const parentIds = new Set(
      filteredUnits.filter((u) => u.parent !== null).map((u) => u.parent as number)
    );
    setCollapsedIds(parentIds);
  };

  const renderCargoBranch = (parentId: number | null) => {
    const children = filteredUnits
      .filter((u) => u.parent === parentId)
      .sort((a, b) => a.id - b.id);

    if (children.length === 0) return null;

    return (
      <ul
        style={{
          listStyle: 'none',
          paddingLeft: parentId ? '24px' : '0',
          borderLeft: parentId ? '2px solid #334155' : 'none',
          margin: 0,
        }}
      >
        {children.map((unit) => {
          const type = itemTypesMap[unit.item_type];
          const isContainer = type?.is_container;
          const loc = unit.current_location ? locationsMap[unit.current_location] : null;
          const dest = unit.destination ? locationsMap[unit.destination] : null;

          const subChildren = filteredUnits.filter((c) => c.parent === unit.id);
          const hasChildren = subChildren.length > 0;
          const isCollapsed = collapsedIds.has(unit.id);

          return (
            <li
              key={unit.id}
              style={{
                margin: '10px 0',
                padding: '12px 16px',
                background: parentId ? '#0f172a' : '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                textAlign: 'left',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div
                  onClick={() => hasChildren && toggleNodeCollapse(unit.id)}
                  style={{ cursor: hasChildren ? 'pointer' : 'default', userSelect: 'none' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {hasChildren && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '20px',
                          height: '20px',
                          borderRadius: '4px',
                          background: 'rgba(59, 130, 246, 0.15)',
                          color: '#60a5fa',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                        }}
                      >
                        {isCollapsed ? '▶' : '▼'}
                      </span>
                    )}

                    <span style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc' }}>
                      {type?.icon || (isContainer ? '📦' : '🥛')}{' '}
                      {type?.name || `Item #${unit.item_type}`}
                    </span>

                    <span
                      style={{
                        padding: '2px 8px',
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        color: '#94a3b8',
                        fontWeight: 600,
                      }}
                    >
                      x{unit.quantity} • #{unit.id}
                    </span>

                    {loc && (
                      <span
                        style={{
                          padding: '2px 8px',
                          background: 'rgba(56, 189, 248, 0.12)',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          color: '#38bdf8',
                        }}
                      >
                        {loc.icon} {loc.name}
                      </span>
                    )}

                    {dest && (
                      <span
                        style={{
                          padding: '2px 8px',
                          background: 'rgba(168, 85, 247, 0.15)',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          color: '#d8b4fe',
                        }}
                      >
                        → {dest.icon} {dest.name}
                      </span>
                    )}

                    {hasChildren && isCollapsed && (
                      <span
                        style={{
                          padding: '2px 8px',
                          background: 'rgba(56, 189, 248, 0.12)',
                          borderRadius: '10px',
                          fontSize: '0.72rem',
                          color: '#38bdf8',
                          fontWeight: 600,
                        }}
                      >
                        {subChildren.length} hidden
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '6px' }}>
                    Total Weight: <strong style={{ color: '#e2e8f0' }}>{unit.total_weight} kg</strong> | Outer Vol:{' '}
                    <strong style={{ color: '#e2e8f0' }}>{unit.total_volume} m³</strong>
                  </div>
                </div>

                <div style={{ display: 'inline-flex', gap: '6px' }}>
                  {unit.parent !== null && (
                    <button
                      type="button"
                      onClick={() => handleUnpack(unit.id)}
                      style={{
                        padding: '5px 10px',
                        background: 'rgba(245, 158, 11, 0.15)',
                        color: '#fcd34d',
                        border: '1px solid #f59e0b',
                        borderRadius: '5px',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                      }}
                    >
                      Unpack
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(unit)}
                    style={{
                      padding: '5px 10px',
                      background: 'rgba(239, 68, 68, 0.15)',
                      color: '#fca5a5',
                      border: '1px solid #ef4444',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {hasChildren && !isCollapsed && renderCargoBranch(unit.id)}
            </li>
          );
        })}
      </ul>
    );
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const res = await deliveryAPI.uploadCargoUnitsExcel(file, effectiveLocationId);
      onNotify('success', res.message);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Filter cargo units by the active header location
  const filteredUnits = useMemo(() => {
    if (selectedLocationId === 'ALL') return cargoUnits;
    if (selectedLocationId === 'UNASSIGNED') {
      return cargoUnits.filter((u) => u.current_location === null);
    }
    return cargoUnits.filter((u) => u.current_location === Number(selectedLocationId));
  }, [cargoUnits, selectedLocationId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await deliveryAPI.createCargoUnit({
        item_type: Number(itemTypeId),
        parent: null,
        quantity: Number(quantity),
        current_location: locationId ? Number(locationId) : null,
        destination: destinationId ? Number(destinationId) : null,
        barcode: barcode.trim() || null,
      });
      setQuantity('1');
      setDestinationId('');
      setBarcode('');
      onNotify('success', 'Created new cargo unit');
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handlePack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childUnitId || !parentContainerId) return;
    try {
      await deliveryAPI.packCargoUnit(Number(childUnitId), Number(parentContainerId));
      setChildUnitId('');
      setParentContainerId('');
      onNotify('success', `Packed unit #${childUnitId} into container #${parentContainerId}`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleUnpack = async (unitId: number) => {
    try {
      await deliveryAPI.packCargoUnit(unitId, null);
      onNotify('success', `Unpacked unit #${unitId}`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleDelete = async (unit: CargoUnit) => {
    const typeName = itemTypesMap[unit.item_type]?.name || `Unit #${unit.id}`;
    if (!window.confirm(`Delete ${typeName} (#${unit.id}) and any nested contents?`)) return;
    try {
      await deliveryAPI.deleteCargoUnit(unit.id);
      onNotify('success', `Deleted #${unit.id}`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const selectedChild = useMemo(
  () => filteredUnits.find((u) => String(u.id) === childUnitId),
  [filteredUnits, childUnitId]
);

const packableContainers = useMemo(() => {
  return filteredUnits.filter((c) => {
    // Must be a container and cannot pack into itself
    if (!itemTypesMap[c.item_type]?.is_container || String(c.id) === childUnitId) {
      return false;
    }
    // If a child item is selected (even when "All Locations" is active),
    // only show target containers at that exact same location
    if (selectedChild) {
      return c.current_location === selectedChild.current_location;
    }
    return true;
  });
}, [filteredUnits, itemTypesMap, childUnitId, selectedChild]);

const cargoMap = useMemo(
    () =>
      cargoUnits.reduce(
        (acc, u) => ({ ...acc, [u.id]: u }),
        {} as Record<number, CargoUnit>
      ),
    [cargoUnits]
  );

  const renderTruckCargoTree = (unitId: number, depth = 0) => {
    const unit = cargoMap[unitId];
    if (!unit) return null;

    const type = itemTypesMap[unit.item_type];
    const children = cargoUnits
      .filter((c) => c.parent === unit.id)
      .sort((a, b) => a.id - b.id);

    const hasChildren = children.length > 0;
    const isCollapsed = collapsedIds.has(unit.id);

    return (
      <div
        key={unit.id}
        style={{
          marginLeft: depth > 0 ? '22px' : '0',
          marginTop: '8px',
          padding: '10px 14px',
          background: depth % 2 === 0 ? '#0f172a' : '#1e293b',
          border: '1px solid #334155',
          borderLeft: depth > 0 ? '3px solid #3b82f6' : '1px solid #334155',
          borderRadius: '8px',
          textAlign: 'left',
        }}
      >
        <div
          onClick={() => hasChildren && toggleNodeCollapse(unit.id)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            cursor: hasChildren ? 'pointer' : 'default',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* EXPAND / COLLAPSE CHEVRON */}
            {hasChildren ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '20px',
                  height: '20px',
                  borderRadius: '4px',
                  background: 'rgba(59, 130, 246, 0.15)',
                  color: '#60a5fa',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                }}
              >
                {isCollapsed ? '▶' : '▼'}
              </span>
            ) : (
              <span style={{ width: '20px', display: 'inline-block' }} />
            )}

            <span style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.95rem' }}>
              {type?.icon || '📦'} {type?.name || `Item #${unit.item_type}`}
            </span>

            <span
              style={{
                padding: '2px 8px',
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '10px',
                fontSize: '0.75rem',
                color: '#94a3b8',
              }}
            >
              x{unit.quantity} • #{unit.id}
            </span>

            {unit.barcode && (
              <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                [{unit.barcode}]
              </span>
            )}

            {hasChildren && isCollapsed && (
              <span
                style={{
                  padding: '2px 8px',
                  background: 'rgba(56, 189, 248, 0.12)',
                  borderRadius: '10px',
                  fontSize: '0.72rem',
                  color: '#38bdf8',
                  fontWeight: 600,
                }}
              >
                {children.length} {children.length === 1 ? 'item' : 'items'} hidden
              </span>
            )}
          </div>

          <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            <strong style={{ color: '#e2e8f0' }}>{unit.total_weight} kg</strong> •{' '}
            <strong style={{ color: '#e2e8f0' }}>{unit.total_volume} m³</strong>
          </div>
        </div>

        {/* RENDER NESTED CHILDREN ONLY WHEN EXPANDED */}
        {hasChildren && !isCollapsed && (
          <div style={{ marginTop: '6px' }}>
            {children.map((child) => renderTruckCargoTree(child.id, depth + 1))}
          </div>
        )}
      </div>
    );
  };


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* UNIFIED LOCATION FILTER BAR (Controls Create Form, Pack Form & Tree) */}
      <div
        style={{
          background: '#1e293b',
          border: `1px solid ${selectedLocationId !== 'ALL' ? '#3b82f6' : '#334155'}`,
          borderRadius: '12px',
          padding: '14px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          transition: 'border-color 0.2s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left' }}>
          <span style={{ fontSize: '1.2rem' }}>📍</span>
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>
              Active Facility Scope
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Filters cargo creation, container packing, and the inventory tree below
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <select
            aria-label="Filter by Location"
            value={selectedLocationId}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedLocationId(e.target.value)}
            style={{
              ...fieldStyle,
              width: 'auto',
              minWidth: '240px',
              fontWeight: 600,
              border: `1px solid ${selectedLocationId !== 'ALL' ? '#3b82f6' : '#334155'}`,
            }}
          >
            <option value="ALL">🌐 All Locations ({cargoUnits.length} units)</option>
            <option value="UNASSIGNED">❓ Unassigned</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.icon} {loc.name} ({loc.location_type})
              </option>
            ))}
          </select>

          {selectedLocationId !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedLocationId('ALL')}
              style={{
                padding: '0 12px',
                height: '40px',
                background: '#0f172a',
                color: '#94a3b8',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>
      {/* TOP GRID: CREATE CARGO UNIT + PACK INTO CONTAINER */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
        {/* 1. CREATE CARGO UNIT FORM */}
        <form
          onSubmit={handleCreate}
          style={{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* CARD HEADER WITH BULK EXCEL ACTIONS ON TOP-RIGHT */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
          {/* Card Header */}
          <h2
            style={{
              fontSize: '1.1rem',
              margin: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: '#f8fafc',
            }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '26px',
                height: '26px',
                borderRadius: '6px',
                background: 'rgba(59, 130, 246, 0.2)',
                color: '#60a5fa',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </span>
            Create Cargo Unit
          </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <a
                href={deliveryAPI.getCargoUnitsTemplateUrl(effectiveLocationId)}
                download
                title="Download Excel Template (.xlsx)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  background: '#0f172a',
                  color: '#93c5fd',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                📥 Template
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
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  background: 'rgba(22, 163, 74, 0.2)',
                  color: '#4ade80',
                  border: '1px solid rgba(34, 197, 94, 0.4)',
                  borderRadius: '6px',
                  cursor: uploading ? 'wait' : 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                {uploading ? 'Uploading...' : '📤 Import .xlsx'}
              </button>
            </div>
          </div>

          {/* ROW 1: ITEM TYPE + QUANTITY */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px', alignItems: 'end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
              <label htmlFor="cu-type" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Item / Container Type
              </label>
              <select
                id="cu-type"
                value={itemTypeId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                  const newId = e.target.value;
                  setItemTypeId(newId);
                  if (newId && itemTypesMap[Number(newId)]?.is_container) {
                    setQuantity('1');
                  }
                }}
                required
                style={fieldStyle}
              >
                <option value="">-- Select Item or Container --</option>
                {itemTypes.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.icon} {it.name} ({it.sku})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
              <label htmlFor="cu-qty" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Quantity {isCreatingContainer && <span style={{ color: '#38bdf8' }}>(Fixed: 1)</span>}
              </label>
              <input
                id="cu-qty"
                type="number"
                min="1"
                max={isCreatingContainer ? 1 : undefined}
                value={isCreatingContainer ? '1' : quantity}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuantity(e.target.value)}
                disabled={isCreatingContainer}
                required
                style={{
                  ...fieldStyle,
                  opacity: isCreatingContainer ? 0.6 : 1,
                  cursor: isCreatingContainer ? 'not-allowed' : 'text',
                }}
              />
            </div>
          </div>

          {/* ROW 2: INITIAL LOCATION + BARCODE */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
              <label htmlFor="cu-loc" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Initial Location
              </label>
              <select
                id="cu-loc"
                value={locationId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setLocationId(e.target.value)}
                style={fieldStyle}
              >
                <option value="">-- Unassigned --</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.icon} {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
              <label htmlFor="cu-dest" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Destination *
              </label>
              <select
                id="cu-dest"
                value={destinationId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDestinationId(e.target.value)}
                required
                style={fieldStyle}
              >
                <option value="">-- Select Destination --</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.icon} {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
              <label
                htmlFor="cu-barcode"
                style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500, whiteSpace: 'nowrap' }}
              >
                Barcode / SSCC
              </label>
              <input
                id="cu-barcode"
                type="text"
                placeholder="Optional (e.g. SSCC-00192)"
                value={barcode}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBarcode(e.target.value)}
                style={fieldStyle}
              />
            </div>
          </div>

          {/* FULL-WIDTH PRIMARY SUBMIT BUTTON */}
          <button
            type="submit"
            style={{
              width: '100%',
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
            + Create Cargo Unit
          </button>
        </form>


        {/* 2. PACK INTO CONTAINER FORM */}
        <form
            onSubmit={handlePack}
            style = {{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            }}>

            <h2 style={{ fontSize: '1.15rem', margin: 0, textAlign: 'left' }}>📦 Pack Cargo into Container</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
                <label htmlFor="cu-type" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Item or Box to Pack</label>
                  {/* 1. Item or Box to Pack */}
                  <select
                    id="pack-child"
                    value={childUnitId}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                      setChildUnitId(e.target.value);
                      setParentContainerId(''); // Reset target container when item changes
                    }}
                    required
                    style={fieldStyle}
                  >
                    <option value="">-- Select Cargo Unit --</option>
                    {filteredUnits.map((u) => {
                      const t = itemTypesMap[u.item_type];
                      const loc = u.current_location ? locationsMap[u.current_location] : null;
                      return (
                        <option key={u.id} value={u.id}>
                          #{u.id} {t?.icon} {t?.name} (x{u.quantity}) — {u.total_weight} kg
                          {selectedLocationId === 'ALL' && loc ? ` [${loc.name}]` : ''}
                        </option>
                      );
                    })}
                  </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="cu-type" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Target Container (Box / Pallet)</label>
            
            {/* 2. Target Container (Box / Pallet) */}
            <select
              id="pack-parent"
              value={parentContainerId}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setParentContainerId(e.target.value)}
              required
              style={fieldStyle}
            >
              <option value="">-- Select Target Container --</option>
              {packableContainers.map((c) => {
                const t = itemTypesMap[c.item_type];
                const loc = c.current_location ? locationsMap[c.current_location] : null;
                return (
                  <option key={c.id} value={c.id}>
                    #{c.id} {t?.icon} {t?.name} — Current: {c.total_weight} kg (Max: {t?.max_load_weight_kg} kg)
                    {selectedLocationId === 'ALL' && loc ? ` [${loc.name}]` : ''}
                  </option>
                );
              })}
            </select>
            </div>

            <button
                type="submit"
                style={{
                    padding: '10px 18px',
                    background: '#16a34a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    height: '40px',
                    alignSelf: 'flex-end',
                }}> Pack Item </button>
        </form>
    </div>


      {/* 3. HIERARCHICAL CARGO TREE */}
      <section
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '12px',
          padding: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', margin: 0, textAlign: 'left' }}>
            Cargo Hierarchy ({filteredUnits.length} units)
          </h2>

          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button
              type="button"
              onClick={expandAllNodes}
              style={{
                padding: '4px 10px',
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '4px',
                color: '#93c5fd',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAllNodes}
              style={{
                padding: '4px 10px',
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '4px',
                color: '#94a3b8',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              Collapse All
            </button>
          </div>
        </div>

        {filteredUnits.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
            No cargo units found at this location.
          </div>
        ) : (
          renderCargoBranch(null)
        )}
      </section>


    </div>
);
};

export default CargoUnitsView;
