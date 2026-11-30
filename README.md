# 🚚 FreightArt — Supply Chain & Recursive Cargo Packing

> **Manage. Pack. Deliver.**  
> A modern web application for organizing supply chain catalogs, packing nested cargo containers (`Product → Box → Pallet → Bulk`), managing fleet vehicles, and tracking multi-tier shipments.

🌐 **Live Demo:** `https://someone-is-here.github.io/Freight-Art/`

---

## 📸 Screenshots

> *Place your UI screenshots inside `docs/screenshots/` to display them below.*

### Item & Container Catalog
Manage products and packaging containers with unit weights, outer dimensions, inner capacity limits, and one-click Excel templates.

### Supply Chain Locations & Fleet
Configure factories, regional warehouses, and retail stores alongside your delivery truck fleet.

### Cargo & Recursive Packing
Scope operations to a specific facility, create product batches or containers, pack items into boxes and pallets, and inspect live rolled-up weights and volumes.

### Shipments & Truck Manifests
Dispatch trucks across supply chain routes with real-time payload and volume utilization bars, inspect collapsible cargo trees, and view highlighted **Most Consolidated Items (`★ MCI`)**.

---

## ✨ Key Features

- **📦 Recursive Container Packing:** Nest products inside boxes, boxes onto pallets, and pallets into bulk loads with automatic weight (`kg`) and volume (`m³`) rollups.
- **🛡️ Smart Capacity & Route Checks:** Prevents overloading containers or trucks, blocks cross-location packing, and automatically updates locations for all nested items upon delivery.
- **★ Most Consolidated Item (`MCI`) Highlighting:** Automatically identifies and highlights the highest consolidated containers or standalone products sharing a uniform route inside every truck manifest.
- **📊 Excel (`.xlsx`) Templates & Bulk Import:** Download ready-to-use Excel templates with built-in dropdown lists and bulk-import catalogs, locations, trucks, or pre-nested cargo hierarchies.
- **📍 Facility-Scoped Workspace:** Filter creation, packing, and inventory trees by a single facility or view your entire supply chain at once.

---

## 🚀 Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/someone-is-here/Freight-Art.git
   cd freight_art
   ```

2. **Install dependencies and start the app:**
   ```bash
   npm install
   npm run dev
   ```

3. Open **`http://localhost:5173`** in your browser.
