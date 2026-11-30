import { useEffect, useState, useMemo, useCallback } from 'react';
import { deliveryAPI } from './features/delivery/api/delivery.api';

// Model Types
import {
  type ItemType,
  type Location,
  type CargoUnit,
  type Truck,
  type Shipment,
} from './features/delivery/types/delivery.types';

// Feature Views
import { ItemTypesView } from './features/delivery/views/ItemTypesView';
import { LocationsView } from './features/delivery/views/LocationsView';
import { CargoUnitsView } from './features/delivery/views/CargoUnitsView';
import { TrucksView } from './features/delivery/views/TrucksView';
import { ShipmentsView } from './features/delivery/views/ShipmentsView';

// Navigation
type ViewKey =  'cargoUnits' | 'shipments' |'itemTypes' | 'locations' | 'trucks';

const NAV_TABS: { key: ViewKey; label: string }[] = [
  { key: 'cargoUnits', label: '📐 Cargo & Packing' },
  { key: 'shipments', label: '🗺️ Shipments' },
  { key: 'itemTypes', label: '📦 Item & Container Types' },
  { key: 'locations', label: '🏭 Locations' },
  { key: 'trucks', label: '🚛 Fleet Trucks' },
];

export function App() {
  const [activeView, setActiveView] = useState<ViewKey>('cargoUnits');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Domain Data State
  const [itemTypes, setItemTypes] = useState<ItemType[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [cargoUnits, setCargoUnits] = useState<CargoUnit[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);

  // Global Notification Banner
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
  }, []);

  const loadAllData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [typesData, locData, cargoData, truckData, shipData] = await Promise.all([
        deliveryAPI.getItemTypes(),
        deliveryAPI.getLocations(),
        deliveryAPI.getCargoUnits(),
        deliveryAPI.getTrucks(),
        deliveryAPI.getShipments(),
      ]);
      setItemTypes(typesData);
      setLocations(locData);
      setCargoUnits(cargoData);
      setTrucks(truckData);
      setShipments(shipData);

      if (isManual) {
        notify('success', 'Data synced with server.');
      }
    } catch (err: any) {
      notify('error', err.message || 'Failed to connect to FreightArt API');
    } finally {
      setLoading(false);
      if (isManual) {
        // Keep spinner visible for at least 300ms so the user sees visual confirmation
        setTimeout(() => setRefreshing(false), 300);
      }
    }
  }, [notify]);

  useEffect(() => {
    loadAllData(false);
  }, [loadAllData]);

  // Fast O(1) lookup map for ItemTypes across Cargo & Shipment views
  const itemTypesMap = useMemo(() => {
    return itemTypes.reduce(
      (acc, item) => ({ ...acc, [item.id]: item }),
      {} as Record<number, ItemType>
    );
  }, [itemTypes]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0f172a',
        color: '#f8fafc',
        padding: '32px 20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* HEADER */}
        <header
          style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
            border: '1px solid #334155',
            borderRadius: '16px',
            padding: '24px 28px',
            marginBottom: '24px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.35)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px',
            textAlign: 'left',
          }}
        >
          {/* LEFT: BRAND BADGE + TITLE */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.6rem',
                boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)',
                flexShrink: 0,
              }}
            >
              🚚
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 800,
                    lineHeight: 1.25,        // <-- Prevents bottom clipping on "g" and "p"
                    paddingBottom: '2px',    // <-- Extra breathing room for gradient text mask
                    margin: 0,
                    letterSpacing: '-0.02em',
                    background: 'linear-gradient(90deg, #f8fafc 0%, #93c5fd 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                  FreightArt Supply Chain & Packing
                </h1>

                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    background: 'rgba(34, 197, 94, 0.15)',
                    color: '#4ade80',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                  }}
                >
                  ● Live System
                </span>
              </div>

              <p
                style={{
                  color: '#94a3b8',
                  marginTop: '4px',
                  marginBottom: 0,
                  fontSize: '0.9rem',
                }}
              >
                Pack smart. Load right. Deliver fast.
              </p>
            </div>
          </div>

          {/* RIGHT: LIVE METRIC PILLS + REFRESH */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'flex',
                gap: '10px',
                padding: '6px 12px',
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid #334155',
                borderRadius: '10px',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ color: '#94a3b8' }}>
                🏭 <strong style={{ color: '#f8fafc' }}>{locations.length}</strong> Nodes
              </span>
              <span style={{ color: '#334155' }}>|</span>
              <span style={{ color: '#94a3b8' }}>
                📦 <strong style={{ color: '#f8fafc' }}>{cargoUnits.length}</strong> Units
              </span>
              <span style={{ color: '#334155' }}>|</span>
              <span style={{ color: '#94a3b8' }}>
                🚛 <strong style={{ color: '#f8fafc' }}>{trucks.length}</strong> Trucks
              </span>
            </div>

            <button
              type="button"
              onClick={() => loadAllData(true)}
              disabled={refreshing}
              style={{
                padding: '9px 14px',
                background: refreshing ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.15)',
                color: '#93c5fd',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                borderRadius: '10px',
                cursor: refreshing ? 'wait' : 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  transition: 'transform 0.4s ease',
                  transform: refreshing ? 'rotate(360deg)' : 'rotate(0deg)',
                }}
              >
                ↻
              </span>
              {refreshing ? 'Syncing...' : 'Refresh'}
            </button>

          </div>
        </header>

        {/* GLOBAL NOTIFICATION BANNER */}
        {banner && (
          <div
            style={{
              padding: '14px 18px',
              marginBottom: '24px',
              borderRadius: '8px',
              background:
                banner.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)',
              color: banner.type === 'error' ? '#fca5a5' : '#86efac',
              border: `1px solid ${banner.type === 'error' ? '#ef4444' : '#22c55e'}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span>
              <strong>{banner.type === 'error' ? 'Validation Error:' : 'Success:'}</strong>{' '}
              {banner.text}
            </span>
            <button
              onClick={() => setBanner(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '1rem',
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* TOP NAVIGATION TABS */}
        <nav
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '28px',
            borderBottom: '1px solid #334155',
            paddingBottom: '12px',
            flexWrap: 'wrap',
          }}
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeView === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setBanner(null);
                  setActiveView(tab.key);
                }}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  background: isActive ? '#3b82f6' : '#1e293b',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  transition: 'background 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* ACTIVE VIEW CONTENT */}
        {loading ? (
          <div
            style={{
              padding: '48px',
              textAlign: 'center',
              background: '#1e293b',
              borderRadius: '12px',
              color: '#94a3b8',
            }}
          >
            Loading logistics data...
          </div>
        ) : (
          <main>
            {activeView === 'cargoUnits' && (
              <CargoUnitsView
                cargoUnits={cargoUnits}
                itemTypes={itemTypes}
                itemTypesMap={itemTypesMap}
                locations={locations}
                onRefresh={loadAllData}
                onNotify={notify}
              />
            )}

            {activeView === 'shipments' && (
              <ShipmentsView
                shipments={shipments}
                trucks={trucks}
                locations={locations}
                cargoUnits={cargoUnits}
                itemTypesMap={itemTypesMap}
                onRefresh={loadAllData}
                onNotify={notify}
              />
            )}

            {activeView === 'itemTypes' && (
              <ItemTypesView
                itemTypes={itemTypes}
                onRefresh={loadAllData}
                onNotify={notify}
              />
            )}

            {activeView === 'locations' && (
              <LocationsView
                locations={locations}
                onRefresh={loadAllData}
                onNotify={notify}
              />
            )}

            {activeView === 'trucks' && (
              <TrucksView
                trucks={trucks}
                onRefresh={loadAllData}
                onNotify={notify}
              />
            )}

          </main>
        )}
      </div>
    </div>
  );
}

export default App;
