import React from 'react';
import { type CargoUnit, type ItemType } from '../features/delivery/types/delivery.types';

interface CargoTreeProps {
  units: CargoUnit[];
  itemTypesMap: Record<number, ItemType>;
  parentId?: number | null;
  onUnpack: (unitId: number) => void;
}

export const CargoTree: React.FC<CargoTreeProps> = ({
  units,
  itemTypesMap,
  parentId = null,
  onUnpack,
}) => {
  const currentLevelUnits = units.filter((u) => u.parent === parentId);
  if (currentLevelUnits.length === 0) return null;

  return (
    <ul style={{ listStyleType: 'none', paddingLeft: parentId ? '24px' : '0', borderLeft: parentId ? '2px solid #334155' : 'none', margin: 0 }}>
      {currentLevelUnits.map((unit) => {
        const type = itemTypesMap[unit.item_type];
        const isContainer = type?.is_container;

        return (
          <li key={unit.id} style={{ margin: '10px 0', padding: '12px 16px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '1.05rem', fontWeight: 600, color: '#f8fafc' }}>
                  {isContainer ? '📦' : '🥛'} {type?.name || `Item #${unit.item_type}`}
                </span>
                <span style={{ marginLeft: '8px', padding: '2px 8px', background: '#0f172a', borderRadius: '12px', fontSize: '0.8rem', color: '#94a3b8' }}>
                  x{unit.quantity} • ID #{unit.id}
                </span>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '4px' }}>
                  Weight: <strong style={{ color: '#e2e8f0' }}>{unit.total_weight} kg</strong> | Volume: <strong style={{ color: '#e2e8f0' }}>{unit.total_volume} m³</strong>
                  {isContainer && type?.max_load_weight_kg && (
                    <span style={{ color: '#38bdf8' }}> (Capacity: {type.max_load_weight_kg} kg / {type.max_inner_volume_m3} m³)</span>
                  )}
                </div>
              </div>

              {unit.parent !== null && (
                <button
                  onClick={() => onUnpack(unit.id)}
                  style={{ padding: '6px 12px', cursor: 'pointer', background: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', border: '1px solid #ef4444', borderRadius: '6px', fontWeight: 500 }}
                >
                  Unpack
                </button>
              )}
            </div>

            <CargoTree units={units} itemTypesMap={itemTypesMap} parentId={unit.id} onUnpack={onUnpack} />
          </li>
        );
      })}
    </ul>
  );
};