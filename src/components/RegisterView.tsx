import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAppContext } from '@/context/AppContext';
import { fetchSamplesHistory, fetchSampleResult, downloadStickerWithAuth, cancelSample } from '@/services/api';
import { formatDateYYYYMMDD, downloadBlob, checkValue, parseDateSafe } from '@/utils/helpers';
import Spinner from '@/components/Spinner';
import type { RegisterRow, RegisterSortKey, StatusFilter, ResultData } from '@/types';

// ============================================================
// Normalize API row → internal Lithuanian-named RegisterRow
// ============================================================
function normalizeRow(row: any): RegisterRow {
  const clientId = row.client_id ?? row.clientId ?? null;
  const clientName = row.client_name ?? row.clientName ?? '';
  const pickupDate = row.pickup_date ?? row.pickupDate ?? null;
  const responseDate = row.response_date ?? row.responseDate ?? null;
  const warehouseName = row.warehouse_name ?? row.warehouseName ?? row.delivery_place ?? '';
  const deliveryPlace = row.delivery_place ?? row.pristatymo_vieta ?? row.warehouse_name ?? '';
  const annexNumber = row.annex_number ?? row.annexNumber ?? row.annex_id ?? '';
  const resultSent = row.result_sent ?? row.resultSent ?? row.rezultatas_issiustas ?? null;
  const courierCalled = row.courier_called ?? row.courierCalled ?? row.kurjeris_iskviestas ?? null;
  const shipped = row.shipped ?? row.pristatyta ?? null;
  const recipientEmail = row.recipient_email ?? row.recipientEmail ?? row.gavejo_pastas ?? '';
  const manager = row.manager ?? row.vadybininkas ?? '–';
  const variety = row.variety ?? row.product_group ?? row.veisle ?? '';
  const shipmentNumber = row.shipment_number ?? row.siuntos_nr ?? row.lpexpress_id ?? '';
  const note = row.note ?? row.pastaba ?? '';
  const rawStatus = row.status ?? row.statusas ?? '';
  const statusLower = typeof rawStatus === 'string' ? rawStatus.toLowerCase() : rawStatus;
  const statusNormalized =
    statusLower === 'canceled' || statusLower === 'cancelled'
      ? 'anuliuotas'
      : statusLower === 'active'
        ? 'aktyvus'
        : rawStatus;
  const code = row.code ?? row.kodas ?? '';
  const sampleQuantity = row.sample_quantity ?? row.kiekis ?? '';
  const klientasManual =
    row.klientas_manual !== undefined
      ? row.klientas_manual
      : !clientId && clientName
        ? clientName
        : '';

  return {
    ...row,
    kodas: code,
    klientas: clientName
      ? { pavadinimas: clientName, Id: clientId }
      : row.klientas ?? null,
    klientas_manual: klientasManual,
    vadybininkas: manager || '–',
    CreatedAt: row.created_at ?? row.CreatedAt ?? pickupDate,
    atsakymas: row.response ?? row.atsakymas ?? null,
    atsakymo_data: responseDate,
    kurjeris_iskviestas: courierCalled,
    pristatyta: shipped,
    rezultatas_issiustas: resultSent,
    paemimo_data: pickupDate,
    gavejo_pastas: recipientEmail,
    statusas: statusNormalized,
    sandelys: row.sandelys ?? warehouseName,
    supplierLocation: row.supplierLocation ?? warehouseName,
    elevatorLocation: row.elevatorLocation ?? warehouseName,
    pristatymo_vieta: row.pristatymo_vieta ?? deliveryPlace,
    priedo_pavadinimas: row.priedo_pavadinimas ?? annexNumber,
    veisle: variety,
    siuntos_nr: shipmentNumber,
    pastaba: note,
    issiusta:
      row.issiusta !== undefined
        ? row.issiusta
        : row.shipment_label_id
          ? true
          : row.samples_sent ?? true,
    kiekis: sampleQuantity,
  } as RegisterRow;
}

const RegisterView: React.FC = () => {
  const { state, dispatch, customAlert, customConfirm } = useAppContext();
  const [isLoading, setIsLoading] = useState(false);
  const [resultModal, setResultModal] = useState<{ open: boolean; title: string; data: ResultData[] | null; loading: boolean; sampleCode: string }>({ open: false, title: '', data: null, loading: false, sampleCode: '' });

  const loadRegister = useCallback(async () => {
    if (!state.authToken) return;
    setIsLoading(true);
    try {
      const rawRows = await fetchSamplesHistory(state.authToken, state.registerYearFilter);
      const normalized = (Array.isArray(rawRows) ? rawRows : []).map(normalizeRow);
      dispatch({ type: 'SET_REGISTER_ROWS', payload: normalized });
    } catch (err: any) {
      if (err.message && !err.message.includes('400')) {
        console.error('Klaida gaunant registrą:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [state.authToken, state.registerYearFilter, dispatch]);

  useEffect(() => {
    loadRegister();
  }, [loadRegister]);

  // Filtering and sorting
  const filteredRows = useMemo(() => {
    let rows = [...state.registerRows];

    if (state.registerAnnexFilter) {
      const q = state.registerAnnexFilter.toLowerCase();
      rows = rows.filter((r) => {
        const t1 = (r.klientas?.pavadinimas || '').toLowerCase();
        const t2 = (r.klientas_manual || '').toLowerCase();
        return t1.includes(q) || t2.includes(q);
      });
    }

    if (state.registerStatusFilter !== 'visi') {
      rows = rows.filter((r) => {
        switch (state.registerStatusFilter) {
          case 'aktyvus': return r.statusas !== 'anuliuotas' && !r.rezultatas_issiustas;
          case 'anuliuotas': return r.statusas === 'anuliuotas' && !r.rezultatas_issiustas;
          case 'atsakyta': return !!r.atsakymas;
          case 'uzbaigtas': return !!r.rezultatas_issiustas;
          default: return true;
        }
      });
    }

    // Year filtering handled server-side via API query param

    // Sort
    rows.sort((a, b) => {
      const key = state.registerSortKey;
      let va: unknown, vb: unknown;
      if (key === 'CreatedAt') {
        va = a.CreatedAt || a.createdAt || a.created_at;
        vb = b.CreatedAt || b.createdAt || b.created_at;
      } else if (key === 'busena') {
        const oa = typeof a._busena === 'number' ? a._busena : 0;
        const ob = typeof b._busena === 'number' ? b._busena : 0;
        if (oa !== ob) return state.registerSortDir === 'asc' ? oa - ob : ob - oa;
        return 0;
      } else if (key === 'kurjeris') {
        const oa = (a as any)._kurjeris || 0;
        const ob = (b as any)._kurjeris || 0;
        if (oa !== ob) return state.registerSortDir === 'asc' ? oa - ob : ob - oa;
        return 0;
      } else {
        va = (a as any)[key];
        vb = (b as any)[key];
      }
      const da = parseDateSafe(va as string);
      const db = parseDateSafe(vb as string);
      if (!isNaN(da) && !isNaN(db)) return state.registerSortDir === 'asc' ? da - db : db - da;
      const sa = String(va ?? '').toLowerCase();
      const sb = String(vb ?? '').toLowerCase();
      const cmp = sa < sb ? -1 : sa > sb ? 1 : 0;
      return state.registerSortDir === 'asc' ? cmp : -cmp;
    });

    return rows;
  }, [state.registerRows, state.registerAnnexFilter, state.registerStatusFilter, state.registerSortKey, state.registerSortDir]);

  const handleSort = (key: RegisterSortKey) => {
    if (state.registerSortKey === key) {
      dispatch({ type: 'SET_REGISTER_SORT', payload: { key, dir: state.registerSortDir === 'asc' ? 'desc' : 'asc' } });
    } else {
      dispatch({ type: 'SET_REGISTER_SORT', payload: { key, dir: 'asc' } });
    }
  };

  const sortIndicator = (key: RegisterSortKey) => state.registerSortKey === key ? (state.registerSortDir === 'asc' ? '↑' : '↓') : '↕';

  const handleBackToMain = () => {
    dispatch({ type: 'SET_VIEW', payload: 'process' });
  };

  const handleViewResult = async (sampleCode: string) => {
    setResultModal({ open: true, title: `Rezultato duomenys - ${sampleCode}`, data: null, loading: true, sampleCode });
    try {
      const data = await fetchSampleResult(state.authToken, sampleCode);
      setResultModal((prev) => ({ ...prev, data, loading: false }));
    } catch {
      setResultModal((prev) => ({ ...prev, data: [], loading: false }));
    }
  };

  const handleExportExcel = async () => {
    if (!state.authToken) { customAlert('Reikalingas prieigos raktas eksportui.'); return; }
    try {
      const { exportToExcel } = await import('@/services/api');
      const blob = await exportToExcel(state.authToken, {
        annex: state.registerAnnexFilter,
        status: state.registerStatusFilter,
        year: state.registerYearFilter,
        sortKey: state.registerSortKey,
        sortDir: state.registerSortDir,
      }, filteredRows);
      downloadBlob(blob, `meginiu_registras_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch {
      customAlert('Nepavyko eksportuoti į Excel.');
    }
  };

  const handleDownloadSampleSticker = async (sampleNumber: string) => {
    try {
      const blob = await downloadStickerWithAuth(state.authToken, 'sample', sampleNumber);
      downloadBlob(blob, `meginio_lipdukas_${sampleNumber}.pdf`);
    } catch {
      customAlert('Nepavyko atsisiųsti lipduko.');
    }
  };

  const handleCancelSample = (sampleCode: string) => {
    customConfirm('Ar tikrai norite anuliuoti?', async (confirmed) => {
      if (!confirmed) return;
      try {
        await cancelSample(state.authToken, sampleCode);
        dispatch({
          type: 'UPDATE_REGISTER_ROW',
          payload: { code: sampleCode, updates: { statusas: 'anuliuotas' } },
        });
        customAlert('Mėginys sėkmingai anuliuotas.');
      } catch {
        customAlert('Nepavyko anuliuoti mėginio. Bandykite dar kartą.');
      }
    });
  };

  const handleUniversalEmail = () => {
    dispatch({
      type: 'SHOW_MODAL',
      payload: { type: 'universalEmail', title: 'Pakartotinis laiškas', data: { rows: filteredRows } },
    });
  };

  const handleCallCourier = () => {
    dispatch({
      type: 'SHOW_MODAL',
      payload: { type: 'courier', title: 'Iškviesti kurjerį' },
    });
  };

  return (
    <div className="w-full max-w-none mx-auto px-4 py-1">
      <div className="bg-white p-4 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">Išsiųstų Mėginių Registras</h2>

        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button onClick={handleBackToMain} className="bg-gray-100 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200">
              Atgal į procesą
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <button onClick={handleExportExcel} className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700">
              Eksportas į Excel
            </button>
            <button onClick={handleUniversalEmail} className="bg-purple-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-purple-700">
              Pakartotinis laiškas
            </button>
            <button onClick={handleCallCourier} className="bg-orange-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-orange-700">
              Iškviesti kurjerį
            </button>
          </div>
        </div>

        {/* Filter */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Filtruoti pagal "Tiekėjas"</label>
          <input
            type="text"
            value={state.registerAnnexFilter}
            onChange={(e) => dispatch({ type: 'SET_REGISTER_ANNEX_FILTER', payload: e.target.value })}
            placeholder="Įveskite tiekėjo pavadinimą..."
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Status filter */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Filtruoti pagal statusą</label>
          <div className="flex items-center justify-between">
            <div className="flex space-x-6">
              {(['visi', 'aktyvus', 'anuliuotas', 'atsakyta', 'uzbaigtas'] as StatusFilter[]).map((v) => (
                <label key={v} className="flex items-center">
                  <input
                    type="radio"
                    name="status-filter"
                    checked={state.registerStatusFilter === v}
                    onChange={() => dispatch({ type: 'SET_REGISTER_STATUS_FILTER', payload: v })}
                    className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    {v === 'visi' ? 'Visi' : v === 'aktyvus' ? 'Aktyvūs' : v === 'anuliuotas' ? 'Anuliuoti' : v === 'atsakyta' ? 'Su rezultatais' : 'Užbaigti'}
                  </span>
                </label>
              ))}
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-700">Metai:</label>
                <input
                  type="number"
                  min={2020}
                  max={2035}
                  value={state.registerYearFilter}
                  onChange={(e) => dispatch({ type: 'SET_REGISTER_YEAR_FILTER', payload: e.target.value })}
                  className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <a
                href="https://lpexpress.lt/history"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-3 py-1 text-sm font-medium text-white bg-yellow-600 rounded hover:bg-yellow-700"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="mr-2">
                  <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
                </svg>
                Siuntos savitarna
              </a>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-scroll overflow-y-auto border rounded-lg pb-20" style={{ maxHeight: '55vh' }}>
          {isLoading ? (
            <div className="flex justify-center items-center py-8"><Spinner /><span className="ml-2">Kraunama...</span></div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vadybininkas</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Užpildymo data</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rezultatas gautas</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rezultatas išsiųstas</th>
                  <th onClick={() => handleSort('paemimo_data')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none">
                    Paėmimo Data <span className="text-gray-400">{sortIndicator('paemimo_data')}</span>
                  </th>
                  <th onClick={() => handleSort('kodas')} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none">
                    Mėginio Nr. <span className="text-gray-400">{sortIndicator('kodas')}</span>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pastaba</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tiekėjas</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paėmimo Vieta</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Siunčiama į</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sutarties Priedas</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Veislė</th>
                  <th onClick={() => handleSort('busena')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none">
                    Būsena <span className="text-gray-400">{sortIndicator('busena')}</span>
                  </th>
                  <th onClick={() => handleSort('gavejo_pastas')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none">
                    Gavėjo paštas <span className="text-gray-400">{sortIndicator('gavejo_pastas')}</span>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Siuntos Nr.</th>
                  <th onClick={() => handleSort('kurjeris')} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none">
                    Kurjeris <span className="text-gray-400">{sortIndicator('kurjeris')}</span>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statusas</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRows.length === 0 ? (
                  <tr><td colSpan={17} className="text-center p-4">Duomenų nerasta.</td></tr>
                ) : (
                  filteredRows.map((r, i) => {
                    const kodas = r.kodas || '–';
                    const uzpildymo = formatDateYYYYMMDD((r.CreatedAt || r.createdAt || r.created_at) as string);
                    const paemimo = formatDateYYYYMMDD(r.paemimo_data as string);
                    const tiekejas = r.klientas?.pavadinimas || r.klientas_manual || '–';
                    const pastaba = r.pastaba || r.note || '';
                    const pastabaDisplay = pastaba.length > 25 ? pastaba.slice(0, 25) + '…' : pastaba || '–';
                    const paemimoVieta = r.sandelys || r.supplierLocation || r.elevatorLocation || '–';
                    const siunciama = r.pristatymo_vieta || '–';
                    const priedas = r.priedo_pavadinimas || '–';
                    const veisle = r.veisle || r.variety || '';
                    const gavejoPastas = r.gavejo_pastas || '–';
                    const siuntosNr = r.siuntos_nr || '–';
                    const yraAtsakymas = !!r.atsakymas;
                    const rezultatasIsSiustas = !!r.rezultatas_issiustas;
                    const issiusta = r.issiusta !== undefined ? r.issiusta : true;

                    let busenaText = 'Neišsiųsta';
                    let busenaClass = 'bg-red-100 text-red-800';
                    if (rezultatasIsSiustas) { busenaText = 'Rezultatas išsiųstas'; busenaClass = 'bg-purple-100 text-purple-800'; }
                    else if (r.atsakymo_data) { busenaText = 'Rezultatas gautas'; busenaClass = 'bg-purple-100 text-purple-800'; }
                    else if (issiusta) { busenaText = 'Siunta išsiųsta'; busenaClass = 'bg-green-100 text-green-800'; }

                    const kurjerisIskviestas = !!r.kurjeris_iskviestas;
                    const pristatyta = !!r.pristatyta;
                    const isPaemimoOlder7 = !!r.paemimo_data && (Date.now() - new Date(r.paemimo_data).getTime()) / 86400000 > 7;
                    const kurjerisText = pristatyta || (kurjerisIskviestas && (r.atsakymo_data || isPaemimoOlder7)) ? 'Pristatyta' : kurjerisIskviestas ? 'Iškviestas' : 'Neiškviestas';
                    const kurjerisClass = kurjerisText === 'Pristatyta' ? 'bg-purple-100 text-purple-800' : kurjerisIskviestas ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800';

                    const rowClass = yraAtsakymas && !rezultatasIsSiustas ? 'bg-blue-50 border-l-2 border-blue-300 hover:bg-blue-100' : 'hover:bg-gray-50';

                    return (
                      <tr key={i} className={rowClass}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{r.vadybininkas || '–'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{uzpildymo}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                          {r.atsakymo_data ? (
                            <button onClick={() => handleViewResult(kodas)} className="inline-flex items-center px-3 py-1 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md">
                              Peržiūra
                            </button>
                          ) : '–'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                          {rezultatasIsSiustas && <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">✓</span>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{paemimo}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          <span
                            className="text-blue-600 hover:text-blue-800 cursor-pointer underline"
                            onClick={() => handleDownloadSampleSticker(kodas)}
                          >
                            {kodas}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800" title={pastaba}>{pastabaDisplay}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{tiekejas}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{paemimoVieta}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{siunciama}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{priedas}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{veisle || '–'}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${busenaClass}`}>{busenaText}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{gavejoPastas}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{siuntosNr}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${kurjerisClass}`}>{kurjerisText}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {rezultatasIsSiustas ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">Užbaigtas</span>
                          ) : r.statusas === 'anuliuotas' ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">Anuliuotas</span>
                          ) : (
                            <button
                              onClick={() => handleCancelSample(kodas)}
                              className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 hover:bg-green-200 cursor-pointer"
                            >
                              Aktyvus
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Result Modal */}
      {resultModal.open && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="relative mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-xl bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">{resultModal.title}</h3>
              <button onClick={() => setResultModal((p) => ({ ...p, open: false }))} className="text-gray-400 hover:text-gray-600">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-sm text-gray-600">
              {resultModal.loading ? (
                <div className="flex justify-center items-center py-8"><Spinner /><span className="ml-2">Kraunama...</span></div>
              ) : !resultModal.data || resultModal.data.length === 0 ? (
                <div className="text-center py-8">Rezultatų nėra.</div>
              ) : (
                <div className="space-y-4">
                  {resultModal.data.map((entry, ei) => (
                    <div key={ei}>
                      <div className="text-lg font-semibold mb-2">Mėginio Nr.: {entry.sampleCode || entry.sample_code || entry.kodas || entry.code}</div>
                      {entry.results.filter((r) => r.tipas === 'vm').length > 0 && (
                        <div className="mb-4">
                          <h4 className="font-semibold text-blue-700 mb-2">Viking Malt</h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {entry.results.filter((r) => r.tipas === 'vm').map((r, ri) => (
                              <React.Fragment key={ri}>
                                {checkValue(r.po_dveju) && <div className="bg-blue-50 rounded-lg p-3 border border-blue-100"><div className="text-sm font-medium text-blue-700">Po 2 d.</div><div className="text-2xl font-bold text-blue-800">{String(r.po_dveju)}%</div><div className="text-xs text-gray-500">Daigumas</div></div>}
                                {checkValue(r.po_keturiu) && <div className="bg-blue-50 rounded-lg p-3 border border-blue-100"><div className="text-sm font-medium text-blue-700">Po 4 d.</div><div className="text-2xl font-bold text-blue-800">{String(r.po_keturiu)}%</div><div className="text-xs text-gray-500">Daigumas</div></div>}
                                {checkValue(r.po_triju_energija) && <div className="bg-blue-50 rounded-lg p-3 border border-blue-100"><div className="text-sm font-medium text-blue-700">Po 3 d.</div><div className="text-2xl font-bold text-blue-800">{String(r.po_triju_energija)}%</div><div className="text-xs text-gray-500">Daigumo energija</div></div>}
                                {checkValue(r.po_penkiu_energija) && <div className="bg-blue-50 rounded-lg p-3 border border-blue-100"><div className="text-sm font-medium text-blue-700">Po 5 d.</div><div className="text-2xl font-bold text-blue-800">{String(r.po_penkiu_energija)}%</div><div className="text-xs text-gray-500">Daigumo energija</div></div>}
                              </React.Fragment>
                            ))}
                          </div>
                        </div>
                      )}
                      {entry.results.filter((r) => r.tipas === 'biliunai').length > 0 && (
                        <div className="mb-4">
                          <h4 className="font-semibold text-green-700 mb-2">Biliunai</h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {entry.results.filter((r) => r.tipas === 'biliunai').map((r, ri) => (
                              <React.Fragment key={ri}>
                                {checkValue(r.po_dveju) && <div className="bg-green-50 rounded-lg p-3 border border-green-100"><div className="text-sm font-medium text-green-700">Po 2 d.</div><div className="text-2xl font-bold text-green-800">{String(r.po_dveju)}%</div><div className="text-xs text-gray-500">Daigumas</div></div>}
                                {checkValue(r.po_keturiu) && <div className="bg-green-50 rounded-lg p-3 border border-green-100"><div className="text-sm font-medium text-green-700">Po 4 d.</div><div className="text-2xl font-bold text-green-800">{String(r.po_keturiu)}%</div><div className="text-xs text-gray-500">Daigumas</div></div>}
                                {checkValue(r.po_triju_energija) && <div className="bg-green-50 rounded-lg p-3 border border-green-100"><div className="text-sm font-medium text-green-700">Po 3 d.</div><div className="text-2xl font-bold text-green-800">{String(r.po_triju_energija)}%</div><div className="text-xs text-gray-500">Daigumo energija</div></div>}
                                {checkValue(r.po_penkiu_energija) && <div className="bg-green-50 rounded-lg p-3 border border-green-100"><div className="text-sm font-medium text-green-700">Po 5 d.</div><div className="text-2xl font-bold text-green-800">{String(r.po_penkiu_energija)}%</div><div className="text-xs text-gray-500">Daigumo energija</div></div>}
                              </React.Fragment>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegisterView;
