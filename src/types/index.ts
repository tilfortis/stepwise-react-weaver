// ============================================================
// Type definitions for the sample shipping process application
// ============================================================

// --- Scenarios ---
export type ScenarioValue =
  | 'farm-vm'
  | 'farm-biliunai'
  | 'elevator-vm'
  | 'elevator-biliunai'
  | 'elevator-office'
  | 'office-vm'
  | 'manual';

export interface ScenarioOption {
  value: ScenarioValue;
  label: string;
  isManual?: boolean;
}

// --- Suppliers & Annexes ---
export interface AnnexData {
  Id?: string | number | null;
  id?: string | number | null;
  klientai_id?: string | number | null;
  Klientai_id?: string | number | null;
  nr: string;
  date?: string;
  data?: string;
  quantity?: string;
  kiekis?: string;
  pradžia?: string;
  pabaiga?: string;
  pristatymas_nuo?: string;
  pristatymas_iki?: string;
  pradzia?: string;
  delivery_from?: string;
  delivery_until?: string;
  vadybininkas?: string;
  manager?: string;
  veisle?: string;
  variety?: string;
}

export interface SupplierAddress {
  street?: string;
  building?: string;
  building_number?: string;
  city?: string;
  postal_code?: string;
}

export interface Supplier {
  Id: string | number | null;
  id?: string | number | null;
  name: string;
  pavadinimas?: string;
  kodas: string;
  code?: string;
  miestas: string;
  city?: string;
  gatve: string;
  street?: string;
  pastato_nr: string;
  building_number?: string;
  pasto_kodas: string;
  postal_code?: string;
  address?: string | SupplierAddress;
  statusas?: string;
  email?: string;
  priedai: AnnexData[];
  annexes?: AnnexData[];
}

// --- Elevators ---
export interface Elevator {
  Id: string | number | null;
  id?: string | number | null;
  pavadinimas: string;
  name?: string;
  kodas: string;
  code?: string;
  isorinis_kodas?: string | null;
  external_code?: string | null;
  miestas: string;
  city?: string;
  gatve: string;
  street?: string;
  pastato_nr: string;
  building_number?: string;
  pasto_kodas: string;
  postal_code?: string;
  address?: SupplierAddress;
}

// --- Samples ---
export interface SelectedSample {
  isManual?: boolean;
  supplier: Supplier | { name: string; address?: string; email?: string; Id?: string | number | null; id?: string | number | null };
  annex: AnnexData;
  sampleNumber: string;
  groupIndex: number;
  groupTotal: number;
  note: string;
}

// --- Shipment form ---
export interface ShipmentFormData {
  shipCity: string;
  shipStreet: string;
  shipBuilding: string;
  shipPostal: string;
  shipName: string;
  shipPhone: string;
  shipWeight: string;
  shipParts: string;
}

// --- Manual Recipient ---
export type ManualRecipientKey = 'biliunai' | 'viking_malt' | 'ofisas' | null;

export interface ManualRecipient {
  key: ManualRecipientKey;
  name: string | null;
  address: string | null;
  contact: string | null;
  phone: string | null;
}

// --- Register ---
export interface RegisterRow {
  kodas: string;
  code?: string;
  sampleNumber?: string;
  sample_number?: string;
  vadybininkas: string;
  CreatedAt?: string;
  createdAt?: string;
  created_at?: string;
  atsakymas?: boolean;
  atsakymo_data?: string;
  kurjeris_iskviestas?: boolean;
  pristatyta?: boolean;
  rezultatas_issiustas?: boolean | string;
  paemimo_data?: string;
  pickup_date?: string;
  pickupDate?: string;
  pickup_time?: string;
  gavejo_pastas?: string;
  statusas?: string;
  status?: string;
  sandelys?: string;
  supplierLocation?: string;
  elevatorLocation?: string;
  pickup_location?: string;
  delivery_place?: string;
  pristatymo_vieta?: string;
  priedo_pavadinimas?: string;
  veisle?: string;
  variety?: string;
  siuntos_nr?: string | null;
  shipment_number?: string | null;
  lpexpress_id?: string | null;
  pastaba?: string;
  note?: string;
  issiusta?: boolean;
  klientas?: { Id?: string | number; pavadinimas?: string };
  klientas_manual?: string;
  priedas?: { Id?: string | number; nr?: string };
  annex_number?: string;
  annex_id?: string;
  annexId?: string;
  kiekis?: string;
  busena?: string;
  _busena?: number;
  _busenaText?: string;
  _kurjeris?: number;
  kurjeris?: string;
  shipment_label_id?: string;
  samples_sent?: boolean;
  paemimo_vieta?: string;
}

export type RegisterSortKey = 'CreatedAt' | 'paemimo_data' | 'kodas' | 'busena' | 'gavejo_pastas' | 'kurjeris';
export type SortDirection = 'asc' | 'desc';
export type StatusFilter = 'visi' | 'aktyvus' | 'anuliuotas' | 'atsakyta' | 'uzbaigtas';

// --- API Payloads ---
export interface SamplePayloadItem {
  sampleNumber: string;
  pickupDate: string;
  supplierId: string | number | null;
  annexId: string | number | null;
  annex: string | null;
  quantity: string;
  variety: string;
  sampleCount: number;
  annexTotalCount: number;
  sampleCountDisplay: string;
  note: string;
  supplierName: string;
  supplierAddress: string;
}

export interface GenerateLabelPayload {
  scenario: ScenarioValue | 'manual-only-label';
  isElevatorScenario: boolean;
  elevatorId: string | number | null;
  pickupDate: string;
  manualRecipientKey: ManualRecipientKey;
  manualRecipientName: string | null;
  manualRecipientAddress: string | null;
  manualRecipientContact: string | null;
  manualRecipientPhone: string | null;
  shipment: ShipmentFormData;
  samples: SamplePayloadItem[];
  multipleSuppliers: boolean;
  fromElevator: boolean;
}

export interface SendEmailPayload {
  scenario: string;
  to: string;
  cc?: string;
  subject: string;
  body: string;
  pickupDate?: string | null;
  pickupTime?: string;
  pickupAddress?: string;
  samples: Array<{
    clientId: string | number | null;
    sampleNumber: string;
    annex: string | null;
    vadybininkas: string;
  }>;
}

export interface SendResultsEmailPayload {
  sample_id: string;
  to: string;
  cc?: string;
  subject: string;
  body: string;
  attachments: string[];
}

// --- Result Data ---
export interface ResultEntry {
  tipas: string;
  type?: string;
  po_dveju?: number | string | null;
  after_two?: number | string | null;
  po2?: number | string | null;
  po_keturiu?: number | string | null;
  after_four?: number | string | null;
  po4?: number | string | null;
  po_triju_energija?: number | string | null;
  after_three?: number | string | null;
  po3?: number | string | null;
  po_penkiu_energija?: number | string | null;
  after_five?: number | string | null;
  po5?: number | string | null;
}

export interface ResultData {
  sampleCode?: string | null;
  sample_code?: string | null;
  sample_id?: string | null;
  kodas?: string | null;
  code?: string | null;
  results: ResultEntry[];
}

// --- Courier ---
export interface CourierPackage {
  barcode: string;
  idRef: string;
}

// --- Recipient Details ---
export interface RecipientDetails {
  name: string;
  contact: string;
  address: string;
  phone: string;
}
