import React, { useState, useMemo } from 'react';
import { DataTable, type Column } from '../../../components/ui/DataTable';
import {
  type CargoUnit,
  type ItemType,
  type Location,
  type Shipment,
  type Truck,
} from '../types/delivery.types';
import { deliveryAPI } from '../api/delivery.api';

interface ShipmentsViewProps {
  shipments: Shipment[];
  trucks: Truck[];
  locations: Location[];
  cargoUnits: CargoUnit[];
  itemTypesMap: Record<number, ItemType>;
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

export const ShipmentsView: React.FC<ShipmentsViewProps> = ({
  shipments,
  trucks,
  locations,
  cargoUnits,
  itemTypesMap,
  onRefresh,
  onNotify,
}) => {
  // --- DISPATCH FORM STATE ---
  const [selectedTruckId, setSelectedTruckId] = useState('');
  const [originId, setOriginId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [selectedCargoIds, setSelectedCargoIds] = useState<number[]>([]);

  // --- TABLE SORT STATE ---
  const [sortAsc, setSortAsc] = useState(false); // Newest shipments first by default

  // Lookup maps
  const locationsMap = useMemo(
    () => locations.reduce((acc, l) => ({ ...acc, [l.id]: l }), {} as Record<number, Location>),
    [locations]
  );

  const trucksMap = useMemo(
    () => trucks.reduce((acc, t) => ({ ...acc, [t.id]: t }), {} as Record<number, Truck>),
    [trucks]
  );

  const cargoMap = useMemo(
    () => cargoUnits.reduce((acc, u) => ({ ...acc, [u.id]: u }), {} as Record<number, CargoUnit>),
    [cargoUnits]
  );

  // Valid origins (Factories & Warehouses only; Stores cannot originate shipments)
  const validOrigins = useMemo(
    () => locations.filter((l) => l.location_type !== 'STORE'),
    [locations]
  );

  // Valid destinations based on selected origin (Factory -> Warehouse, Warehouse -> Store/Warehouse)
  const validDestinations = useMemo(() => {
    const origin = locationsMap[Number(originId)];
    if (!origin) return locations;
    if (origin.location_type === 'FACTORY') {
      return locations.filter((l) => l.location_type === 'WAREHOUSE');
    }
    return locations.filter((l) => l.id !== origin.id);
  }, [locations, locationsMap, originId]);

  // Only top-level cargo physically sitting at the selected origin can be loaded
  const availableCargoAtOrigin = useMemo(() => {
    if (!originId) return [];
    return cargoUnits.filter(
      (u) => u.parent === null && u.current_location === Number(originId)
    );
  }, [cargoUnits, originId]);

  const selectedTruck = useMemo(
    () => trucksMap[Number(selectedTruckId)],
    [trucksMap, selectedTruckId]
  );

  // Real-time truck payload & volume metrics
  const loadMetrics = useMemo(() => {
    const chosen = availableCargoAtOrigin.filter((u) => selectedCargoIds.includes(u.id));
    const currentWeight = chosen.reduce((sum, u) => sum + parseFloat(u.total_weight || '0'), 0);
    const currentVolume = chosen.reduce((sum, u) => sum + parseFloat(u.total_volume || '0'), 0);

    const maxW = selectedTruck ? parseFloat(selectedTruck.max_weight_kg) : 0;
    const maxV = selectedTruck ? parseFloat(selectedTruck.max_volume_m3) : 0;

    const weightPct = maxW > 0 ? (currentWeight / maxW) * 100 : 0;
    const volumePct = maxV > 0 ? (currentVolume / maxV) * 100 : 0;

    return {
      currentWeight: currentWeight.toFixed(2),
      currentVolume: currentVolume.toFixed(3),
      maxW,
      maxV,
      weightPct,
      volumePct,
      isOverloaded: (maxW > 0 && currentWeight > maxW) || (maxV > 0 && currentVolume > maxV),
    };
  }, [availableCargoAtOrigin, selectedCargoIds, selectedTruck]);

  const sortedShipments = useMemo(() => {
    return [...shipments].sort((a, b) => (sortAsc ? a.id - b.id : b.id - a.id));
  }, [shipments, sortAsc]);

    // --- TRUCK MANIFEST MODAL STATE ---
  const [inspectedShipmentId, setInspectedShipmentId] = useState<number | null>(null);

  const inspectedShipment = useMemo(
    () => shipments.find((s) => s.id === inspectedShipmentId) || null,
    [shipments, inspectedShipmentId]
  );

  // Tree 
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
      cargoUnits.filter((u) => u.parent !== null).map((u) => u.parent as number)
    );
    setCollapsedIds(parentIds);
  };

  // Recursive renderer for a cargo unit and everything packed inside it
  const renderTruckCargoTree = (unitId: number, depth = 0) => {
    const unit = cargoMap[unitId];
    if (!unit) return null;

    const type = itemTypesMap[unit.item_type];
    const dest = unit.destination ? locationsMap[unit.destination] : null;
    const isMci = inspectedShipment?.mci_item_ids?.includes(unit.id) ?? false;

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
          background: isMci
            ? 'rgba(34, 197, 94, 0.08)'
            : depth % 2 === 0
              ? '#0f172a'
              : '#1e293b',
          border: isMci ? '1px solid rgba(34, 197, 94, 0.55)' : '1px solid #334155',
          borderLeft: isMci
            ? '4px solid #22c55e'
            : depth > 0
              ? '3px solid #3b82f6'
              : '1px solid #334155',
          borderRadius: '8px',
          textAlign: 'left',
        }}
      >
        <div
          onClick={(e) => {
            if (hasChildren) toggleNodeCollapse(unit.id);
          }}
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

            {dest && (
              <span
                style={{
                  padding: '2px 8px',
                  background: 'rgba(168, 85, 247, 0.15)',
                  borderRadius: '10px',
                  fontSize: '0.75rem',
                  color: '#d8b4fe',
                  fontWeight: 500,
                }}
              >
                → {dest.icon} {dest.name}
              </span>
            )}
            {isMci && (
              <span
                title="Most Consolidated Item (MCI)"
                style={{
                  padding: '2px 8px',
                  background: 'rgba(34, 197, 94, 0.2)',
                  border: '1px solid rgba(34, 197, 94, 0.5)',
                  borderRadius: '10px',
                  fontSize: '0.72rem',
                  color: '#4ade80',
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                }}
              >
                ★ MCI
              </span>
            )}
          </div>

          <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            <strong style={{ color: '#e2e8f0' }}>{unit.total_weight} kg</strong> •{' '}
            <strong style={{ color: '#e2e8f0' }}>{unit.total_volume} m³</strong>
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <div style={{ marginTop: '6px' }}>
            {children.map((child) => renderTruckCargoTree(child.id, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const toggleCargo = (id: number) => {
    setSelectedCargoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCargoIds.length === 0) {
      onNotify('error', 'Please select at least one cargo unit to load onto the truck.');
      return;
    }

    try {
      await deliveryAPI.createShipment({
        truck: Number(selectedTruckId),
        origin: Number(originId),
        destination: Number(destinationId),
        cargo_units: selectedCargoIds,
      });

      setSelectedCargoIds([]);
      setOriginId('');
      setDestinationId('');
      onNotify('success', 'Shipment dispatched successfully!');
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleMarkDelivered = async (shipment: Shipment) => {
    try {
      await deliveryAPI.markShipmentDelivered(shipment.id);
      onNotify('success', `Shipment #${shipment.id} delivered and cargo locations updated.`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleDelete = async (shipment: Shipment) => {
    if (!window.confirm(`Delete Shipment #${shipment.id}?`)) return;
    try {
      await deliveryAPI.deleteShipment(shipment.id);
      onNotify('success', `Deleted Shipment #${shipment.id}`);
      onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const columns: Column<Shipment>[] = [
    {
      header: `ID ${sortAsc ? '▲' : '▼'}`,
      onHeaderClick: () => setSortAsc(!sortAsc),
      render: (row) => <span style={{ color: '#64748b', fontWeight: 600 }}>#{row.id}</span>,
    },
    {
      header: 'Route',
      minWidth: '240px',
      render: (row) => {
        const orig = locationsMap[row.origin];
        const dest = locationsMap[row.destination];
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>
              {orig?.icon} <strong>{orig?.name || `#${row.origin}`}</strong>
            </span>
            <span style={{ color: '#64748b' }}>→</span>
            <span>
              {dest?.icon} <strong>{dest?.name || `#${row.destination}`}</strong>
            </span>
          </div>
        );
      },
    },
    {
      header: 'Truck',
      minWidth: '170px',
      render: (row) => {
        const truck = trucksMap[row.truck];
        return (
          <button
            type="button"
            onClick={() => setInspectedShipmentId(row.id)}
            title="Click to inspect full truck cargo hierarchy"
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'inherit',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>🚛 {truck ? truck.model_name : `Truck #${row.truck}`}</span>
            {truck && (
              <span style={{ color: '#38bdf8', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                [{truck.license_plate}]
              </span>
            )}
          </button>
        );
      },
    },
    {
      header: 'Loaded Cargo',
      minWidth: '180px',
      render: (row) => (
        <div
          onClick={() => setInspectedShipmentId(row.id)}
          title="Click to inspect nested contents"
          style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', cursor: 'pointer' }}
        >
          {row.cargo_units.map((unitId) => {
            const unit = cargoMap[unitId];
            const type = unit ? itemTypesMap[unit.item_type] : null;
            return (
              <span
                key={unitId}
                style={{
                  padding: '3px 9px',
                  background: '#0f172a',
                  border: '1px solid #3b82f6',
                  borderRadius: '10px',
                  fontSize: '0.75rem',
                  color: '#93c5fd',
                  fontWeight: 600,
                }}
              >
                {type?.icon || '📦'} #{unitId} {type?.name || ''} 🔍
              </span>
            );
          })}
        </div>
      ),
    },
    {
      header: 'Status',
      render: (row) => {
        const isDelivered = row.status === 'DELIVERED';
        return (
          <span
            style={{
              padding: '4px 10px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 600,
              background: isDelivered ? 'rgba(34, 197, 94, 0.15)' : 'rgba(59, 130, 246, 0.15)',
              color: isDelivered ? '#86efac' : '#93c5fd',
            }}
          >
            {isDelivered ? '✅ DELIVERED' : `🚚 ${row.status}`}
          </span>
        );
      },
    },
    {
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', gap: '6px' }}>
          {row.status !== 'DELIVERED' && (
            <button
              type="button"
              onClick={() => handleMarkDelivered(row)}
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
              Mark Delivered
            </button>
          )}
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
      {/* DISPATCH SHIPMENT CARD */}
      <form
        onSubmit={handleCreateShipment}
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
        <h2 style={{ fontSize: '1.15rem', margin: 0, textAlign: 'left' }}>
          🗺️ Dispatch New Shipment
        </h2>

        {/* ROW 1: TRUCK, ORIGIN, DESTINATION */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="sh-truck" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
              Select Truck
            </label>
            <select
              id="sh-truck"
              value={selectedTruckId}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedTruckId(e.target.value)}
              required
              style={fieldStyle}
            >
              <option value="">-- Choose Truck --</option>
              {trucks.map((t) => (
                <option key={t.id} value={t.id}>
                  🚛 {t.model_name} ({t.license_plate}) — Max {t.max_weight_kg}kg / {t.max_volume_m3}m³
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="sh-origin" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                Origin (Factory / Warehouse)
            </label>
            <select
              id="sh-origin"
              value={originId}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                setOriginId(e.target.value);
                setDestinationId('');
                setSelectedCargoIds([]);
              }}
              required
              style={fieldStyle}
            >
              <option value="">-- Choose Origin --</option>
              {validOrigins.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.icon} {l.name} ({l.location_type})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'left' }}>
            <label htmlFor="sh-dest" style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
              Destination
            </label>
            <select
              id="sh-dest"
              value={destinationId}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDestinationId(e.target.value)}
              disabled={!originId}
              required
              style={{ ...fieldStyle, cursor: originId ? 'pointer' : 'not-allowed' }}
            >
              <option value="">-- Choose Destination --</option>
              {validDestinations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.icon} {l.name} ({l.location_type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* LIVE CAPACITY BARS */}
        {selectedTruck && (
          <div
            style={{
              background: '#0f172a',
              padding: '12px 16px',
              borderRadius: '8px',
              border: '1px solid #334155',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '6px' }}>
                <span style={{ color: '#94a3b8' }}>Payload Weight</span>
                <span style={{ color: loadMetrics.weightPct > 100 ? '#f87171' : '#e2e8f0', fontWeight: 600 }}>
                  {loadMetrics.currentWeight} / {loadMetrics.maxW} kg ({Math.round(loadMetrics.weightPct)}%)
                </span>
              </div>
              <div style={{ height: '6px', background: '#1e293b', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(loadMetrics.weightPct, 100)}%`,
                    height: '100%',
                    background: loadMetrics.weightPct > 100 ? '#ef4444' : '#22c55e',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '6px' }}>
                <span style={{ color: '#94a3b8' }}>Cargo Volume</span>
                <span style={{ color: loadMetrics.volumePct > 100 ? '#f87171' : '#e2e8f0', fontWeight: 600 }}>
                  {loadMetrics.currentVolume} / {loadMetrics.maxV} m³ ({Math.round(loadMetrics.volumePct)}%)
                </span>
              </div>
              <div style={{ height: '6px', background: '#1e293b', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(loadMetrics.volumePct, 100)}%`,
                    height: '100%',
                    background: loadMetrics.volumePct > 100 ? '#ef4444' : '#3b82f6',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* CARGO PICKER FOR SELECTED ORIGIN */}
        <div
          style={{
            background: '#0f172a',
            padding: '12px 16px',
            borderRadius: '8px',
            border: '1px solid #334155',
            textAlign: 'left',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '10px', fontWeight: 500 }}>
            Select Top-Level Cargo Available at Origin:
          </div>

          {!originId ? (
            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
              Select an Origin location first to see available pallets and boxes.
            </div>
          ) : availableCargoAtOrigin.length === 0 ? (
            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
              No unpacked top-level cargo units currently located at {locationsMap[Number(originId)]?.name}.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {availableCargoAtOrigin.map((u) => {
                const type = itemTypesMap[u.item_type];
                const isChecked = selectedCargoIds.includes(u.id);
                return (
                  <label
                    key={u.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: `1px solid ${isChecked ? '#3b82f6' : '#334155'}`,
                      background: isChecked ? 'rgba(59, 130, 246, 0.2)' : '#1e293b',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCargo(u.id)}
                      style={{ accentColor: '#3b82f6' }}
                    />
                    <span>
                      {type?.icon} #{u.id} <strong>{type?.name}</strong> (x{u.quantity}) — {u.total_weight} kg / {u.total_volume} m³
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loadMetrics.isOverloaded}
          style={{
            padding: '10px 20px',
            background: loadMetrics.isOverloaded ? '#475569' : '#16a34a',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 600,
            cursor: loadMetrics.isOverloaded ? 'not-allowed' : 'pointer',
            height: '40px',
            alignSelf: 'flex-end',
          }}
        >
          {loadMetrics.isOverloaded ? '⚠️ Truck Capacity Exceeded' : '🚀 Dispatch Shipment'}
        </button>
      </form>

      {/* SHIPMENTS TABLE */}
      <DataTable
        title="Active & Past Shipments"
        data={sortedShipments}
        columns={columns}
        emptyMessage="No shipments dispatched yet."
      />
            {/* TRUCK CARGO HIERARCHY MODAL */}
      {inspectedShipment && (() => {
        const truck = trucksMap[inspectedShipment.truck];
        const orig = locationsMap[inspectedShipment.origin];
        const dest = locationsMap[inspectedShipment.destination];

        const totalWeight = inspectedShipment.cargo_units.reduce(
          (sum, id) => sum + parseFloat(cargoMap[id]?.total_weight || '0'),
          0
        );
        const totalVolume = inspectedShipment.cargo_units.reduce(
          (sum, id) => sum + parseFloat(cargoMap[id]?.total_volume || '0'),
          0
        );

        return (
          <div
            onClick={() => setInspectedShipmentId(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.75)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              zIndex: 1000,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: '#1e293b',
                border: '1px solid #475569',
                borderRadius: '14px',
                padding: '24px',
                width: '100%',
                maxWidth: '90vh',
                maxHeight: '85vh',
                overflowY: 'auto',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
              }}
            >
              {/* MODAL HEADER */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ textAlign: 'left' }}>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#f8fafc' }}>
                    🚛 Truck Manifest — Shipment #{inspectedShipment.id}
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '4px' }}>
                    {truck?.model_name} <span style={{ color: '#38bdf8', fontFamily: 'monospace' }}>[{truck?.license_plate}]</span> •{' '}
                    {orig?.icon} {orig?.name} → {dest?.icon} {dest?.name}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setInspectedShipmentId(null)}
                  style={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    color: '#94a3b8',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              </div>

              {/* LOAD SUMMARY BAR */}
              <div
                style={{
                  display: 'flex',
                  gap: '16px',
                  flexWrap: 'wrap',
                  padding: '10px 14px',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  marginBottom: '16px',
                }}
              >
                <span style={{ color: '#94a3b8' }}>
                  Total Payload: <strong style={{ color: '#f8fafc' }}>{totalWeight.toFixed(2)}</strong>
                  {truck ? ` / ${truck.max_weight_kg} kg` : ' kg'}
                </span>
                <span style={{ color: '#334155' }}>|</span>
                <span style={{ color: '#94a3b8' }}>
                  Total Volume: <strong style={{ color: '#f8fafc' }}>{totalVolume.toFixed(3)}</strong>
                  {truck ? ` / ${truck.max_volume_m3} m³` : ' m³'}
                </span>
              </div>

              {/* RECURSIVE HIERARCHY TREE */}
              <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      color: '#94a3b8',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                    }} >
                    Loaded Cargo Hierarchy
                  </span>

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
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }} >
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
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }} >
                      Collapse All
                    </button>
                  </div>
                </div>
                {inspectedShipment.cargo_units.map((unitId) => renderTruckCargoTree(unitId, 0))}
              
            </div>
          </div>
        );
      })()}

    </div>
  );
};

export default ShipmentsView;
