export interface ItemType {
  id: number;
  name: string;
  sku: string;
  icon: string;
  is_container: boolean;
  weight_kg: string; // DRF serializes Decimal as string by default
  volume_m3: string;
  max_load_weight_kg: string | null;
  max_inner_volume_m3: string | null;
}

export interface Location {
  id: number;
  name: string;
  location_type: 'FACTORY' | 'WAREHOUSE' | 'STORE';
  icon: string;
  address: string;
}

export interface CargoUnit {
  id: number;
  item_type: number;
  parent: number | null;
  quantity: number;
  current_location: number | null;
  destination: number;
  barcode: string | null;
  total_weight: string;
  total_volume: string;
}

export interface Truck {
  id: number;
  license_plate: string;
  model_name: string;
  max_weight_kg: string;
  max_volume_m3: string;
}

export interface Shipment {
  id: number;
  truck: number;
  origin: number;
  destination: number;
  cargo_units: number[];
  mci_item_ids?: number[];
  status: 'PLANNED' | 'IN_TRANSIT' | 'DELIVERED';
  departure_time: string | null;
  arrival_time: string | null;
}
