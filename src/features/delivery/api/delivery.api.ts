import { type ItemType, type Location, type CargoUnit, type Truck, type Shipment } from '../types/delivery.types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';


async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

    if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));

    let message = 'API Request Failed';

    if (Array.isArray(errorData)) {
      message = errorData.join(', ');
    } else if (errorData.__all__) {
      message = Array.isArray(errorData.__all__) ? errorData.__all__.join(', ') : String(errorData.__all__);
    } else if (errorData.error) {
      message = Array.isArray(errorData.error) ? errorData.error.join(', ') : String(errorData.error);
    } else if (errorData.non_field_errors) {
      message = Array.isArray(errorData.non_field_errors) ? errorData.non_field_errors.join(', ') : String(errorData.non_field_errors);
    } else if (typeof errorData === 'object' && Object.keys(errorData).length > 0) {
      message = Object.entries(errorData)
        .map(([k, v]) => `${k === '__all__' ? '' : `${k}: `}${Array.isArray(v) ? v.join(', ') : v}`)
        .join(' | ');
    }

    throw new Error(message);
  }

  return response.json();
}

export const deliveryAPI = {
  // Fetch catalogs & entities
  getItemTypes: () => request<ItemType[]>('/item-types/'),
  getLocations: () => request<Location[]>('/locations/'),
  getCargoUnits: () => request<CargoUnit[]>('/cargo-units/'),
  getTrucks: () => request<Truck[]>('/trucks/'),
  getShipments: () => request<Shipment[]>('/shipments/'),

  
  // CREATE endpoints
  createItemType: (data: Omit<ItemType, 'id'>) =>
    request<ItemType>('/item-types/', { method: 'POST', body: JSON.stringify(data) }),

  updateItemType: (id: number, data: Partial<Omit<ItemType, 'id'>>) =>
    request<ItemType>(`/item-types/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
  }),

  deleteItemType: (id: number) =>
    fetch(`${API_BASE}/item-types/${id}/`, { method: 'DELETE' }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Cannot delete item type (it may be in use by existing cargo).');
      }
  }),

  createLocation: (data: Omit<Location, 'id'>) =>
    request<Location>('/locations/', { method: 'POST', body: JSON.stringify(data) }),

  updateLocation: (id: number, data: Partial<Omit<Location, 'id'>>) =>
    request<Location>(`/locations/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
  }),

  deleteLocation: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE}/locations/${id}/`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.detail ||
          'Cannot delete location (it may be referenced by existing cargo or shipments).'
      );
    }
  },

  createCargoUnit: (data: Omit<CargoUnit, 'id' | 'total_weight' | 'total_volume'>) =>
    request<CargoUnit>('/cargo-units/', { method: 'POST', body: JSON.stringify(data) }),

  deleteCargoUnit: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE}/cargo-units/${id}/`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Cannot delete cargo unit (it may be assigned to a shipment).');
    }
  },

  createTruck: (data: Omit<Truck, 'id'>) =>
    request<Truck>('/trucks/', { method: 'POST', body: JSON.stringify(data) }),

  updateTruck: (id: number, data: Partial<Omit<Truck, 'id'>>) =>
    request<Truck>(`/trucks/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
  }),

  deleteTruck: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE}/trucks/${id}/`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.detail ||
          'Cannot delete truck (it may be assigned to existing shipments).'
      );
    }
  },

  createShipment: (data: Omit<Shipment, 'id' | 'status' | 'departure_time' | 'arrival_time'>) =>
    request<Shipment>('/shipments/', { method: 'POST', body: JSON.stringify(data) }),

  deleteShipment: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE}/shipments/${id}/`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Cannot delete shipment.');
    }
  },

  // Custom Actions
  packCargoUnit: (unitId: number, parentId: number | null) =>
    request<CargoUnit>(`/cargo-units/${unitId}/pack/`, {
      method: 'POST',
      body: JSON.stringify({ parent_id: parentId }),
    }),

  markShipmentDelivered: (shipmentId: number) =>
    request<Shipment>(`/shipments/${shipmentId}/mark_delivered/`, { method: 'POST' }),
  
  // Upload functionality
  getItemTypesTemplateUrl: () => `${API_BASE}/item-types/download_template/`,

  uploadItemTypesExcel: async (file: File): Promise<{ message: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/item-types/upload_excel/`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg = Array.isArray(data.error)
        ? data.error.join(' | ')
        : data.error || 'Excel upload failed';
      throw new Error(msg);
    }
    return data;
  },

  getLocationsTemplateUrl: () => `${API_BASE}/locations/download_template/`,

  uploadLocationsExcel: async (file: File): Promise<{ message: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/locations/upload_excel/`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg = Array.isArray(data.error)
        ? data.error.join(' | ')
        : data.error || 'Locations Excel upload failed';
      throw new Error(msg);
    }
    return data;
  },

  getTrucksTemplateUrl: () => `${API_BASE}/trucks/download_template/`,

  uploadTrucksExcel: async (file: File): Promise<{ message: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/trucks/upload_excel/`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg = Array.isArray(data.error)
        ? data.error.join(' | ')
        : data.error || 'Trucks Excel upload failed';
      throw new Error(msg);
    }
    return data;
  },

  getCargoUnitsTemplateUrl: (locationId?: string) => {
    const query = locationId && locationId !== 'ALL' && locationId !== 'UNASSIGNED'
      ? `?location_id=${locationId}`
      : '';
    return `${API_BASE}/cargo-units/download_template/${query}`;
  },

  uploadCargoUnitsExcel: async (file: File, locationId?: string): Promise<{ message: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const query = locationId && locationId !== 'ALL' && locationId !== 'UNASSIGNED'
      ? `?location_id=${locationId}`
      : '';

    const response = await fetch(`${API_BASE}/cargo-units/upload_excel/${query}`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const msg = Array.isArray(data.error)
        ? data.error.join(' | ')
        : data.error || 'Cargo Units Excel upload failed';
      throw new Error(msg);
    }
    return data;
  },

};