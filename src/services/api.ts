import type {
  Supplier,
  Elevator,
  GenerateLabelPayload,
  SendEmailPayload,
  SendResultsEmailPayload,
  ResultData,
  ResultEntry,
  CourierPackage,
  RegisterRow,
  ScenarioValue,
} from '@/types';

// ============================================================
// API Endpoints
// ============================================================
const BASE = 'https://operations.baltijosjavai.lt/webhook';

const ENDPOINTS = {
  suppliers: `${BASE}/get-clients-with-data-new`,
  elevators: `${BASE}/elevators-new`,
  latestNumber: `${BASE}/samples/latest-number-new`,
  updateSample: `${BASE}/update-sample-new`,
  getSamplesHistory: `${BASE}/get-samples-history-new`,
  downloadSampleSticker: `${BASE}/download-sample-sticker-new`,
  downloadPostSticker: `${BASE}/download-post-sticker-new`,
  sendEmail: `${BASE}/send-email-new`,
  sendResultsEmail: `${BASE}/send-sample-results-new`,
  sampleResult: `${BASE}/sample-result-new`,
  sampleResultFile: `${BASE}/sample-result-file-new`,
  cancelSample: `${BASE}/cancel-parcel-new`,
  courierPackage: `${BASE}/courier/package`,
  exportExcel: `${BASE}/export-to-excel`,
  uiError: `${BASE}/UI/post-error`,
} as const;

// ============================================================
// Helpers
// ============================================================
function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = token;
  return headers;
}

export function postUiError(payload: Record<string, unknown>, token?: string | null) {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = token;
    fetch(ENDPOINTS.uiError, { method: 'POST', headers, body: JSON.stringify(payload) });
  } catch {
    // silent
  }
}

// ============================================================
// Suppliers
// ============================================================
export async function fetchSuppliers(token: string, scenario?: ScenarioValue | null): Promise<Supplier[]> {
  const url = new URL(ENDPOINTS.suppliers);
  if (scenario) url.searchParams.set('scenario', scenario);
  const resp = await fetch(url.toString(), {
    headers: { accept: 'application/json', Authorization: token },
  });
  if (!resp.ok) {
    const body = await resp.text().catch(() => '');
    throw new Error(`Suppliers fetch failed: HTTP ${resp.status}${body ? ' - ' + body : ''}`);
  }
  const data = await resp.json();
  const candidates = Array.isArray(data)
    ? data
    : Array.isArray(data?.suppliers)
    ? data.suppliers
    : Array.isArray(data?.data)
    ? data.data
    : null;
  if (!Array.isArray(candidates)) throw new Error('Neteisingas duomenų formatas');

  return candidates.map((s: Record<string, unknown>) => ({
    ...s,
    Id: s.Id ?? s.id ?? s.ID ?? s.client_id ?? null,
    name: (s.name ?? s.pavadinimas ?? s.title ?? '') as string,
    kodas: (s.kodas ?? s.code ?? s.company_code ?? '') as string,
    miestas: (s.miestas ?? s.city ?? '') as string,
    gatve: (s.gatve ?? s.street ?? '') as string,
    pastato_nr: (s.pastato_nr ?? s.building_number ?? '') as string,
    pasto_kodas: (s.pasto_kodas ?? s.postal_code ?? '') as string,
    address: s.address ?? '',
    statusas: (s.status || s.bukle || '') as string,
    priedai: ((s.priedai ?? s.annexes ?? s.attachments ?? []) as Record<string, unknown>[]).map((a) => ({
      ...a,
      Id: a.Id ?? a.id ?? a.klientai_id ?? a.Klientai_id ?? null,
      nr: (a.nr ?? a.numeris ?? '') as string,
      date: (a.date ?? a.data ?? '') as string,
      quantity: (a.quantity ?? a.kiekis ?? '') as string,
      pradžia: (a.pristatymas_nuo ?? a.pradzia ?? a.delivery_from ?? '') as string,
      pabaiga: (a.pristatymas_iki ?? a.pabaiga ?? a.delivery_until ?? '') as string,
      vadybininkas: (a.vadybininkas ?? a.manager ?? '') as string,
      veisle: (a.veisle ?? a.variety ?? '') as string,
    })),
  })) as Supplier[];
}

// ============================================================
// Elevators
// ============================================================
export async function fetchElevators(token: string, scenario?: ScenarioValue | null): Promise<Elevator[]> {
  const url = new URL(ENDPOINTS.elevators);
  if (scenario) url.searchParams.set('scenario', scenario);
  const headers: Record<string, string> = { accept: 'application/json' };
  if (token) headers['Authorization'] = token;
  const resp = await fetch(url.toString(), { headers });
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  const data = await resp.json();

  let list: Record<string, unknown>[] | null = null;
  if (Array.isArray(data) && data.length && Array.isArray(data[0]?.elevators)) {
    list = data[0].elevators;
  } else if (data && Array.isArray(data.elevators)) {
    list = data.elevators;
  } else if (Array.isArray(data)) {
    list = data;
  }
  if (!Array.isArray(list)) throw new Error('Neteisingas elevatorių formatas');

  return list.map((e) => ({
    ...e,
    Id: e.Id ?? e.id ?? e.ID ?? e.company_id ?? null,
    pavadinimas: (e.pavadinimas ?? e.name ?? '') as string,
    kodas: (e.kodas ?? e.code ?? '') as string,
    isorinis_kodas: (e.external_code ?? e.isorinis_kodas ?? null) as string | null,
    miestas: (e.miestas ?? e.city ?? '') as string,
    gatve: (e.gatve ?? e.street ?? '') as string,
    pastato_nr: (e.pastato_nr ?? e.building_number ?? '') as string,
    pasto_kodas: (e.pasto_kodas ?? e.postal_code ?? '') as string,
  })) as Elevator[];
}

// ============================================================
// Latest sample number
// ============================================================
export async function fetchLatestSampleNumber(token: string): Promise<{ sequence: number; year: number }> {
  const resp = await fetch(ENDPOINTS.latestNumber, {
    headers: { accept: 'application/json', ...(token ? { Authorization: token } : {}) },
  });
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  const data = await resp.json();
  const responseObj = Array.isArray(data) && data.length > 0 ? data[0] : data;
  const latestRaw = responseObj && (responseObj.latest ?? responseObj.data ?? responseObj.value);

  let year = new Date().getFullYear() % 100;
  let latestNum = 0;

  if (typeof latestRaw === 'number' && Number.isFinite(latestRaw)) {
    latestNum = latestRaw;
  } else if (typeof latestRaw === 'string') {
    const match = latestRaw.match(/BJ\s+(\d{2})\s+(\d{1,3})/);
    if (match) {
      year = parseInt(match[1], 10);
      latestNum = parseInt(match[2], 10);
    } else {
      const m = latestRaw.match(/(\d{1,3})(?!.*\d)/);
      latestNum = m ? parseInt(m[1], 10) : 0;
    }
  }

  return { sequence: (Number.isFinite(latestNum) ? latestNum : 0) + 1, year };
}

// ============================================================
// Generate labels / update sample
// ============================================================
export async function generateLabel(token: string, payload: GenerateLabelPayload): Promise<void> {
  const headers = authHeaders(token);
  headers['accept'] = 'application/json';
  const resp = await fetch(ENDPOINTS.updateSample, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    if (resp.status === 401 || resp.status === 403) {
      throw new Error('AUTH_ERROR');
    }
    throw new Error('Update failed');
  }
}

// ============================================================
// Send email (step 5)
// ============================================================
export async function sendEmail(token: string, payload: SendEmailPayload): Promise<void> {
  const resp = await fetch(ENDPOINTS.sendEmail, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
}

// ============================================================
// Send results email
// ============================================================
export async function sendResultsEmail(token: string, payload: SendResultsEmailPayload): Promise<void> {
  const resp = await fetch(ENDPOINTS.sendResultsEmail, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
}

// ============================================================
// Sample results
// ============================================================
export async function fetchSampleResult(token: string, sampleCode: string): Promise<ResultData[]> {
  const resp = await fetch(ENDPOINTS.sampleResult, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ sample_id: sampleCode }),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const raw = await resp.json();
  if (!Array.isArray(raw)) return [];

  return raw.map((entry: Record<string, unknown>) => {
    const sampleCode =
      entry.sampleCode ?? entry.sample_code ?? entry.sample_id ?? entry.kodas ?? entry.code ?? null;
    const results = Array.isArray(entry.results)
      ? (entry.results as Record<string, unknown>[]).map((r) => ({
          ...r,
          tipas: (r.tipas ?? r.type ?? '') as string,
          po_dveju: r.po_dveju ?? r.after_two ?? r.po2 ?? null,
          po_keturiu: r.po_keturiu ?? r.after_four ?? r.po4 ?? null,
          po_triju_energija: r.po_triju_energija ?? r.after_three ?? r.po3 ?? null,
          po_penkiu_energija: r.po_penkiu_energija ?? r.after_five ?? r.po5 ?? null,
        })) as ResultEntry[]
      : [];
    return { ...entry, sampleCode, results } as ResultData;
  });
}

// ============================================================
// Download result file
// ============================================================
export async function downloadResultFile(token: string, sampleCode: string, tipas: string): Promise<Blob> {
  const resp = await fetch(ENDPOINTS.sampleResultFile, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ sample_id: sampleCode, tipas }),
  });
  if (!resp.ok) {
    if (resp.status === 404 || resp.status === 410) {
      throw new Error('FILE_EXPIRED');
    }
    throw new Error(`HTTP ${resp.status}`);
  }
  const blob = await resp.blob();
  if (blob.size === 0) throw new Error('FILE_EXPIRED');
  return blob;
}

// ============================================================
// Download sticker with auth
// ============================================================
export async function downloadStickerWithAuth(
  token: string,
  type: 'sample' | 'post',
  sampleNumber: string,
  scenario?: string | null
): Promise<Blob> {
  const url = type === 'sample' ? ENDPOINTS.downloadSampleSticker : ENDPOINTS.downloadPostSticker;
  const headers: Record<string, string> = {
    accept: 'application/pdf',
    'content-type': 'application/json',
  };
  if (token) headers['Authorization'] = token;
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ sampleNumber, scenario: scenario || null }),
  });
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  return resp.blob();
}

// ============================================================
// Samples history (register)
// ============================================================
export async function fetchSamplesHistory(token: string, year?: string): Promise<RegisterRow[]> {
  const url = new URL(ENDPOINTS.getSamplesHistory);
  if (year) url.searchParams.set('year', year);
  const resp = await fetch(url.toString(), {
    headers: { accept: 'application/json', Authorization: token },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = await resp.json();
  // API may return { data: [...] } or plain array
  if (Array.isArray(json)) return json;
  if (json && Array.isArray(json.data)) return json.data;
  if (Array.isArray(json?.[0])) return json[0];
  return [];
}

// ============================================================
// Cancel sample
// ============================================================
export async function cancelSample(token: string, sampleCode: string): Promise<void> {
  const resp = await fetch(ENDPOINTS.cancelSample, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ sample_id: sampleCode }),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
}

// ============================================================
// Courier packages
// ============================================================
export async function fetchCourierPackages(token: string): Promise<CourierPackage[]> {
  const resp = await fetch(ENDPOINTS.courierPackage, {
    method: 'GET',
    headers: authHeaders(token),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text().catch(() => resp.statusText)}`);
  const data = await resp.json();

  let packages: CourierPackage[] = [];
  if (data && typeof data === 'object') {
    if (data.packages && Array.isArray(data.packages)) {
      packages = data.packages;
    } else if (Array.isArray(data)) {
      if (data.length > 0) {
        if (data[0].packages && Array.isArray(data[0].packages)) {
          packages = data[0].packages;
        } else if (data[0].barcode && data[0].idRef) {
          packages = data;
        } else {
          for (const item of data) {
            if (item.packages && Array.isArray(item.packages)) {
              packages = item.packages;
              break;
            }
          }
        }
      }
    }
  }
  return packages;
}

export async function submitCourierCall(token: string, idRef: string): Promise<void> {
  const resp = await fetch(ENDPOINTS.courierPackage, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ idRef }),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text().catch(() => resp.statusText)}`);
}

// ============================================================
// Export to Excel
// ============================================================
export async function exportToExcel(
  token: string,
  filters: Record<string, string>,
  rows: RegisterRow[]
): Promise<Blob> {
  const resp = await fetch(ENDPOINTS.exportExcel, {
    method: 'POST',
    headers: {
      Authorization: token,
      'Content-Type': 'application/json',
      Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
    body: JSON.stringify({ filters, rows }),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.blob();
}
