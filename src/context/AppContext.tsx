import React, { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react';
import type {
  ScenarioValue,
  Supplier,
  Elevator,
  SelectedSample,
  ShipmentFormData,
  ManualRecipient,
  RegisterRow,
  RegisterSortKey,
  SortDirection,
  StatusFilter,
} from '@/types';

// ============================================================
// State shape
// ============================================================
export interface AppState {
  // View
  view: 'process' | 'register';
  currentStep: number;

  // Auth
  authToken: string;

  // Scenario
  selectedScenario: ScenarioValue | null;
  selectedScenarioText: string;

  // Sample numbering
  sampleSequence: number;
  sampleNumberYear: number;

  // Suppliers & elevators
  suppliers: Supplier[];
  elevators: Elevator[];
  selectedElevator: Elevator | null;

  // Temp form state (add sample)
  tempSelectedSupplier: Supplier | null;
  tempSelectedAnnex: string | null;

  // Samples
  selectedSamples: SelectedSample[];

  // Shipment form
  shipmentForm: ShipmentFormData;

  // Manual recipient
  manualRecipient: ManualRecipient;

  // Generation state
  omnivaGenerated: boolean;
  isManualOnlyLabel: boolean;
  isLoading: boolean;

  // Pickup date
  pickupDate: string;

  // Register
  registerRows: RegisterRow[];
  registerSortKey: RegisterSortKey;
  registerSortDir: SortDirection;
  registerAnnexFilter: string;
  registerStatusFilter: StatusFilter;
  registerYearFilter: string;

  // Modal
  modal: {
    type: 'alert' | 'confirm' | 'result' | 'email' | 'universalEmail' | 'courier' | null;
    title?: string;
    message?: string;
    data?: Record<string, unknown>;
  };
}

// ============================================================
// Initial state
// ============================================================
const today = new Date();
const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

export const initialState: AppState = {
  view: 'process',
  currentStep: 1,
  authToken: localStorage.getItem('authToken') || '',
  selectedScenario: null,
  selectedScenarioText: '',
  sampleSequence: 1,
  sampleNumberYear: new Date().getFullYear() % 100,
  suppliers: [],
  elevators: [],
  selectedElevator: null,
  tempSelectedSupplier: null,
  tempSelectedAnnex: null,
  selectedSamples: [],
  shipmentForm: {
    shipCity: '',
    shipStreet: '',
    shipBuilding: '',
    shipPostal: '',
    shipName: '',
    shipPhone: '',
    shipWeight: '',
    shipParts: '',
  },
  manualRecipient: { key: null, name: null, address: null, contact: null, phone: null },
  omnivaGenerated: false,
  isManualOnlyLabel: false,
  isLoading: false,
  pickupDate: todayISO,
  registerRows: [],
  registerSortKey: 'CreatedAt',
  registerSortDir: 'desc',
  registerAnnexFilter: '',
  registerStatusFilter: 'visi',
  registerYearFilter: new Date().getFullYear().toString(),
  modal: { type: null },
};

// ============================================================
// Actions
// ============================================================
export type AppAction =
  | { type: 'SET_VIEW'; payload: 'process' | 'register' }
  | { type: 'SET_STEP'; payload: number }
  | { type: 'SET_AUTH_TOKEN'; payload: string }
  | { type: 'SET_SCENARIO'; payload: { value: ScenarioValue | null; text: string } }
  | { type: 'SET_SUPPLIERS'; payload: Supplier[] }
  | { type: 'SET_ELEVATORS'; payload: Elevator[] }
  | { type: 'SET_SELECTED_ELEVATOR'; payload: Elevator | null }
  | { type: 'SET_TEMP_SUPPLIER'; payload: Supplier | null }
  | { type: 'SET_TEMP_ANNEX'; payload: string | null }
  | { type: 'ADD_SAMPLES'; payload: SelectedSample[] }
  | { type: 'REMOVE_SAMPLE'; payload: number }
  | { type: 'CLEAR_SAMPLES' }
  | { type: 'SET_SAMPLE_SEQUENCE'; payload: { sequence: number; year: number } }
  | { type: 'INCREMENT_SEQUENCE' }
  | { type: 'SET_SHIPMENT_FORM'; payload: Partial<ShipmentFormData> }
  | { type: 'SET_MANUAL_RECIPIENT'; payload: Partial<ManualRecipient> }
  | { type: 'SET_OMNIVA_GENERATED'; payload: boolean }
  | { type: 'SET_MANUAL_ONLY_LABEL'; payload: boolean }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_PICKUP_DATE'; payload: string }
  | { type: 'SET_REGISTER_ROWS'; payload: RegisterRow[] }
  | { type: 'UPDATE_REGISTER_ROW'; payload: { code: string; updates: Partial<RegisterRow> } }
  | { type: 'SET_REGISTER_SORT'; payload: { key: RegisterSortKey; dir: SortDirection } }
  | { type: 'SET_REGISTER_ANNEX_FILTER'; payload: string }
  | { type: 'SET_REGISTER_STATUS_FILTER'; payload: StatusFilter }
  | { type: 'SET_REGISTER_YEAR_FILTER'; payload: string }
  | { type: 'SHOW_MODAL'; payload: AppState['modal'] }
  | { type: 'HIDE_MODAL' }
  | { type: 'RESET_WIZARD' };

// ============================================================
// Reducer
// ============================================================
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, view: action.payload };
    case 'SET_STEP':
      return { ...state, currentStep: action.payload };
    case 'SET_AUTH_TOKEN':
      return { ...state, authToken: action.payload };
    case 'SET_SCENARIO': {
      const scenarioToday = new Date();
      const scenarioISO = `${scenarioToday.getFullYear()}-${String(scenarioToday.getMonth() + 1).padStart(2, '0')}-${String(scenarioToday.getDate()).padStart(2, '0')}`;
      return {
        ...state,
        selectedScenario: action.payload.value,
        selectedScenarioText: action.payload.text,
        selectedSamples: [],
        selectedElevator: null,
        tempSelectedSupplier: null,
        tempSelectedAnnex: null,
        shipmentForm: { shipCity: '', shipStreet: '', shipBuilding: '', shipPostal: '', shipName: '', shipPhone: '', shipWeight: '', shipParts: '' },
        manualRecipient: { key: null, name: null, address: null, contact: null, phone: null },
        omnivaGenerated: false,
        isManualOnlyLabel: false,
        pickupDate: scenarioISO,
      };
    }
    case 'SET_SUPPLIERS':
      return { ...state, suppliers: action.payload };
    case 'SET_ELEVATORS':
      return { ...state, elevators: action.payload };
    case 'SET_SELECTED_ELEVATOR':
      return { ...state, selectedElevator: action.payload };
    case 'SET_TEMP_SUPPLIER':
      return { ...state, tempSelectedSupplier: action.payload };
    case 'SET_TEMP_ANNEX':
      return { ...state, tempSelectedAnnex: action.payload };
    case 'ADD_SAMPLES':
      return { ...state, selectedSamples: [...state.selectedSamples, ...action.payload] };
    case 'REMOVE_SAMPLE':
      return { ...state, selectedSamples: state.selectedSamples.filter((_, i) => i !== action.payload) };
    case 'CLEAR_SAMPLES':
      return { ...state, selectedSamples: [] };
    case 'SET_SAMPLE_SEQUENCE':
      return { ...state, sampleSequence: action.payload.sequence, sampleNumberYear: action.payload.year };
    case 'INCREMENT_SEQUENCE':
      return { ...state, sampleSequence: state.sampleSequence + 1 };
    case 'SET_SHIPMENT_FORM':
      return { ...state, shipmentForm: { ...state.shipmentForm, ...action.payload } };
    case 'SET_MANUAL_RECIPIENT':
      return { ...state, manualRecipient: { ...state.manualRecipient, ...action.payload } };
    case 'SET_OMNIVA_GENERATED':
      return { ...state, omnivaGenerated: action.payload };
    case 'SET_MANUAL_ONLY_LABEL':
      return { ...state, isManualOnlyLabel: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_PICKUP_DATE':
      return { ...state, pickupDate: action.payload };
    case 'SET_REGISTER_ROWS':
      return { ...state, registerRows: action.payload };
    case 'UPDATE_REGISTER_ROW': {
      const rows = state.registerRows.map((r) => {
        const code = r.kodas || r.code || r.sampleNumber;
        if (code && String(code).trim() === action.payload.code) {
          return { ...r, ...action.payload.updates };
        }
        return r;
      });
      return { ...state, registerRows: rows };
    }
    case 'SET_REGISTER_SORT':
      return { ...state, registerSortKey: action.payload.key, registerSortDir: action.payload.dir };
    case 'SET_REGISTER_ANNEX_FILTER':
      return { ...state, registerAnnexFilter: action.payload };
    case 'SET_REGISTER_STATUS_FILTER':
      return { ...state, registerStatusFilter: action.payload };
    case 'SET_REGISTER_YEAR_FILTER':
      return { ...state, registerYearFilter: action.payload };
    case 'SHOW_MODAL':
      return { ...state, modal: action.payload };
    case 'HIDE_MODAL':
      return { ...state, modal: { type: null } };
    case 'RESET_WIZARD': {
      const resetToday = new Date();
      const resetISO = `${resetToday.getFullYear()}-${String(resetToday.getMonth() + 1).padStart(2, '0')}-${String(resetToday.getDate()).padStart(2, '0')}`;
      return {
        ...state,
        currentStep: 1,
        selectedScenario: null,
        selectedScenarioText: '',
        selectedSamples: [],
        selectedElevator: null,
        tempSelectedSupplier: null,
        tempSelectedAnnex: null,
        shipmentForm: { shipCity: '', shipStreet: '', shipBuilding: '', shipPostal: '', shipName: '', shipPhone: '', shipWeight: '', shipParts: '' },
        manualRecipient: { key: null, name: null, address: null, contact: null, phone: null },
        omnivaGenerated: false,
        isManualOnlyLabel: false,
        isLoading: false,
        pickupDate: resetISO,
      };
    }
    default:
      return state;
  }
}

// ============================================================
// Context
// ============================================================
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  customAlert: (message: string, title?: string) => void;
  customConfirm: (message: string, callback: (confirmed: boolean) => void, title?: string) => void;
  nextSampleNumber: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const customAlert = useCallback(
    (message: string, title = 'Pranešimas') => {
      dispatch({
        type: 'SHOW_MODAL',
        payload: { type: 'alert', title, message },
      });
    },
    [dispatch]
  );

  const confirmCallbackRef = React.useRef<((confirmed: boolean) => void) | null>(null);

  const customConfirm = useCallback(
    (message: string, callback: (confirmed: boolean) => void, title = 'Patvirtinimas') => {
      confirmCallbackRef.current = callback;
      dispatch({
        type: 'SHOW_MODAL',
        payload: { type: 'confirm', title, message, data: {} },
      });
    },
    [dispatch]
  );

  const sampleSeqRef = React.useRef(state.sampleSequence);
  const sampleYearRef = React.useRef(state.sampleNumberYear);
  React.useEffect(() => {
    sampleSeqRef.current = state.sampleSequence;
    sampleYearRef.current = state.sampleNumberYear;
  }, [state.sampleSequence, state.sampleNumberYear]);

  const nextSampleNumber = useCallback(() => {
    const seq = sampleSeqRef.current;
    const padded = String(seq).padStart(3, '0');
    const num = `BJ ${String(sampleYearRef.current).padStart(2, '0')} ${padded}`;
    sampleSeqRef.current = seq + 1;
    dispatch({ type: 'INCREMENT_SEQUENCE' });
    return num;
  }, [dispatch]);

  const contextValue = React.useMemo(
    () => ({ state, dispatch, customAlert, customConfirm, nextSampleNumber }),
    [state, dispatch, customAlert, customConfirm, nextSampleNumber]
  );

  // Expose confirmCallbackRef
  return (
    <AppContext.Provider value={contextValue}>
      <ConfirmCallbackContext.Provider value={confirmCallbackRef}>
        {children}
      </ConfirmCallbackContext.Provider>
    </AppContext.Provider>
  );
}

export const ConfirmCallbackContext = createContext<React.MutableRefObject<((confirmed: boolean) => void) | null> | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}

export function useConfirmCallback() {
  const ref = useContext(ConfirmCallbackContext);
  return ref;
}
