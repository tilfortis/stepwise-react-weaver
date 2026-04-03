import React, { useState, useMemo, useEffect } from 'react';
import { useAppContext } from '@/context/AppContext';
import { sendEmail } from '@/services/api';
import Spinner from '@/components/Spinner';
import { formatDateYYYYMMDD } from '@/utils/helpers';
import type { RegisterRow } from '@/types';

const UniversalEmailModal: React.FC = () => {
  const { state, dispatch, customAlert } = useAppContext();
  const [filter, setFilter] = useState('');
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(new Set());
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState('Mėginių paėmimas');
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);

  const isOpen = state.modal.type === 'universalEmail';

  // Get eligible rows (active, with email)
  const eligibleRows = useMemo(() => {
    if (!isOpen) return [];
    let rows = state.registerRows.filter(
      (r) => r.kodas && r.statusas !== 'anuliuotas'
    );
    if (filter) {
      const q = filter.toLowerCase();
      rows = rows.filter((r) => {
        const code = (r.kodas || '').toLowerCase();
        const client = (r.klientas?.pavadinimas || r.klientas_manual || '').toLowerCase();
        return code.includes(q) || client.includes(q);
      });
    }
    // Sort descending by code
    rows.sort((a, b) => (b.paemimo_data || '').localeCompare(a.paemimo_data || ''));
    return rows;
  }, [isOpen, state.registerRows, filter]);

  // Build email body when selection changes
  useEffect(() => {
    if (!isOpen) return;
    const selected = eligibleRows.filter((r) => selectedCodes.has(r.kodas));
    const today = new Date();
    const dateStr = formatDateYYYYMMDD(today.toISOString());

    let sampleLines = '- (Mėginiai nepasirinkti – papildykite sąrašą)';
    if (selected.length > 0) {
      sampleLines = selected
        .map((r) => {
          const client = r.klientas?.pavadinimas || r.klientas_manual || '–';
          const vadybininkas = r.vadybininkas || '';
          const annex = r.priedo_pavadinimas || '';
          const note = r.pastaba || r.note || '';
          let line = `- ${client}`;
          if (vadybininkas) line += ` (${vadybininkas})`;
          if (annex) line += ` (Sutarties priedas: ${annex})`;
          if (note) line += ` (Pastaba: ${note})`;
          return line;
        })
        .join('\n');
    }

    const pickupDate = selected.length > 0 ? formatDateYYYYMMDD(selected[0].paemimo_data as string) : dateStr;

    const template = `Sveiki,

Informuojame, kad ${pickupDate} bus paimami šie miežių mėginiai:
${sampleLines}

Kurjeris atvyks ${pickupDate} | 12:00-13:30 | ____.

Primename, kad adreso kortelės lipdukas klijuojamas ant siuntos kurjeriui.

Svarbu: Lipdukas mėginiui yra klijuojamas ant miežių mėginio pavyzdžio (2 kg). Jeigu mėginys bus be lipduko, kuris yra sukurtas jus identifikuoti, tyrimas laboratorijoje nebus atliekamas.

Pagarbiai/Kind regards,
Renata Bernotienė
Logistikos administratorė
UAB "Baltijos javai"
Tel. Nr.: +37069858747
Email.: info@baltijosjavai.lt`;

    setBody(template);

    // Auto-fill "to" from first selected row's email
    if (selected.length > 0 && !to) {
      const firstEmail = selected[0].gavejo_pastas;
      if (firstEmail) setTo(firstEmail);
    }
  }, [selectedCodes, eligibleRows, isOpen]);

  if (!isOpen) return null;

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleClose = () => {
    setFilter('');
    setSelectedCodes(new Set());
    setTo('');
    setCc('');
    setSubject('Mėginių paėmimas');
    setBody('');
    dispatch({ type: 'HIDE_MODAL' });
  };

  const handleSend = async () => {
    if (!to.trim()) {
      customAlert('Įveskite gavėjo el. pašto adresą.');
      return;
    }
    const selected = eligibleRows.filter((r) => selectedCodes.has(r.kodas));
    if (selected.length === 0) {
      customAlert('Pasirinkite bent vieną mėginį.');
      return;
    }

    setIsSending(true);
    try {
      await sendEmail(state.authToken, {
        scenario: 'universal',
        to: to.trim(),
        cc: cc.trim() || undefined,
        subject,
        body,
        samples: selected.map((r) => ({
          clientId: r.klientas?.Id ?? null,
          sampleNumber: r.kodas,
          annex: r.priedo_pavadinimas || null,
          vadybininkas: r.vadybininkas || '',
        })),
      });
      customAlert('Laiškas sėkmingai išsiųstas!');
      handleClose();
    } catch {
      customAlert('Nepavyko išsiųsti laiško. Bandykite dar kartą.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[70] flex items-center justify-center">
      <div className="relative mx-auto p-6 border w-full max-w-4xl shadow-lg rounded-xl bg-white">
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-xl font-bold text-gray-900">Pakartotinis laiško siuntimas</h3>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex gap-6">
          {/* Left side - sample list */}
          <div className="w-1/2">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Filtruoti mėginius</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Ieškoti pagal mėginio nr. ar tiekėją..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              <button
                onClick={() => { setFilter(''); setSelectedCodes(new Set()); }}
                className="px-3 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 border border-gray-300"
              >
                Išvalyti
              </button>
            </div>

            <div className="text-sm text-gray-600 mb-2">
              Pasirinkta mėginių: <strong>{selectedCodes.size}</strong>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-y-auto" style={{ maxHeight: '400px' }}>
              {eligibleRows.length === 0 ? (
                <div className="text-center text-gray-400 py-6 text-sm">Mėginių nerasta.</div>
              ) : (
                (() => {
                  // Group rows by client + pickup date
                  const groups: { key: string; client: string; pickupDate: string; rows: typeof eligibleRows }[] = [];
                  const groupMap = new Map<string, typeof groups[0]>();
                  eligibleRows.forEach((r) => {
                    const client = r.klientas?.pavadinimas || r.klientas_manual || '–';
                    const pickupDate = formatDateYYYYMMDD(r.paemimo_data as string);
                    const key = `${client}||${pickupDate}`;
                    let group = groupMap.get(key);
                    if (!group) {
                      group = { key, client, pickupDate, rows: [] };
                      groupMap.set(key, group);
                      groups.push(group);
                    }
                    group.rows.push(r);
                  });

                  return groups.map((group) => {
                    const groupCodes = group.rows.map((r) => r.kodas);
                    const allChecked = groupCodes.every((c) => selectedCodes.has(c));
                    const toggleGroup = () => {
                      setSelectedCodes((prev) => {
                        const next = new Set(prev);
                        if (allChecked) {
                          groupCodes.forEach((c) => next.delete(c));
                        } else {
                          groupCodes.forEach((c) => next.add(c));
                        }
                        return next;
                      });
                    };

                    return (
                      <div key={group.key} className="border-b border-gray-200 last:border-b-0">
                        {/* Group header */}
                        <div
                          className={`flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50 ${allChecked ? 'bg-blue-50' : 'bg-gray-50'}`}
                          onClick={toggleGroup}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              onChange={toggleGroup}
                              className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                              onClick={(e) => e.stopPropagation()}
                            />
                            <span className="font-bold text-gray-800 text-sm">{group.client}</span>
                          </div>
                          <span className="text-xs text-gray-500 whitespace-nowrap">Paėmimo data: {group.pickupDate}</span>
                        </div>
                        {/* Sample rows */}
                        {group.rows.map((r) => {
                          const code = r.kodas;
                          const annex = r.priedo_pavadinimas || '';
                          const note = r.pastaba || r.note || '';
                          const isChecked = selectedCodes.has(code);
                          return (
                            <div
                              key={code}
                              className={`pl-11 pr-4 py-2 cursor-pointer hover:bg-gray-50 border-t border-gray-100 ${isChecked ? 'bg-blue-50' : ''}`}
                              onClick={() => toggleCode(code)}
                            >
                              <div className="font-bold text-gray-900 text-sm">{code}</div>
                              <div className="text-xs text-gray-500 mt-0.5">
                                {annex ? `Sutarties priedas: ${annex}` : 'Sutarties priedas: Nėra'}
                                {note && ` • Pastaba: ${note}`}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  });
                })()
              )}
            </div>
          </div>

          {/* Right side - email form */}
          <div className="w-1/2 space-y-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Kam</label>
              <input
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="gavėjas@example.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">CC</label>
              <input
                type="email"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="papildomi.gavejai@example.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Tema</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Laiško tekstas</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={14}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm font-mono"
              />
              <p className="text-xs text-gray-400 mt-1">
                Turinys automatiškai užpildomas pagal pasirinktus mėginius, tačiau galite jį redaguoti.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 flex justify-end space-x-3">
          <button onClick={handleClose} className="px-5 py-2 bg-gray-100 text-gray-800 font-medium rounded-lg hover:bg-gray-200 border border-gray-300">
            Atšaukti
          </button>
          <button
            onClick={handleSend}
            disabled={isSending}
            className="px-5 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSending && <Spinner />}
            {isSending ? 'Siunčiama...' : 'Siųsti'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UniversalEmailModal;
