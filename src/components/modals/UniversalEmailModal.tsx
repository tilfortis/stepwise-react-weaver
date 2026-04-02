import React, { useState, useMemo } from 'react';
import { useAppContext } from '@/context/AppContext';
import { sendResultsEmail } from '@/services/api';
import Spinner from '@/components/Spinner';
import type { RegisterRow } from '@/types';

const UniversalEmailModal: React.FC = () => {
  const { state, dispatch, customAlert } = useAppContext();
  const [selectedCode, setSelectedCode] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (state.modal.type !== 'universalEmail') return null;

  const rows = (state.modal.data?.rows as RegisterRow[]) || state.registerRows;

  // Only show rows that have an email and are active (not cancelled/completed)
  const eligibleRows = rows.filter(
    (r) => r.gavejo_pastas && r.statusas !== 'anuliuotas' && r.kodas
  );

  const selectedRow = eligibleRows.find((r) => r.kodas === selectedCode);

  const handleClose = () => {
    dispatch({ type: 'HIDE_MODAL' });
  };

  const handleSend = async () => {
    if (!selectedRow || !selectedRow.gavejo_pastas) {
      customAlert('Pasirinkite mėginį su gavėjo el. paštu.');
      return;
    }
    setIsSending(true);
    try {
      await sendResultsEmail(state.authToken, {
        sample_id: selectedRow.kodas,
        to: selectedRow.gavejo_pastas,
        subject: `Mėginio ${selectedRow.kodas} rezultatai`,
        body: `Siunčiame mėginio ${selectedRow.kodas} rezultatus.`,
        attachments: [],
      });
      customAlert(`Laiškas sėkmingai išsiųstas adresu ${selectedRow.gavejo_pastas}`);
      dispatch({ type: 'HIDE_MODAL' });
    } catch {
      customAlert('Nepavyko išsiųsti laiško. Bandykite dar kartą.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[70] flex items-center justify-center">
      <div className="relative mx-auto p-6 border w-full max-w-lg shadow-lg rounded-xl bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Pakartotinis laiškas</h3>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pasirinkite mėginį</label>
            <select
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">-- Pasirinkite --</option>
              {eligibleRows.map((r) => (
                <option key={r.kodas} value={r.kodas}>
                  {r.kodas} — {r.klientas?.pavadinimas || r.klientas_manual || '–'} ({r.gavejo_pastas})
                </option>
              ))}
            </select>
          </div>

          {selectedRow && (
            <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
              <div><span className="font-medium">Mėginys:</span> {selectedRow.kodas}</div>
              <div><span className="font-medium">Gavėjas:</span> {selectedRow.gavejo_pastas}</div>
              <div><span className="font-medium">Tiekėjas:</span> {selectedRow.klientas?.pavadinimas || selectedRow.klientas_manual || '–'}</div>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end space-x-3">
          <button onClick={handleClose} className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300">
            Atšaukti
          </button>
          <button
            onClick={handleSend}
            disabled={!selectedCode || isSending}
            className="px-4 py-2 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {isSending && <Spinner />}
            {isSending ? 'Siunčiama...' : 'Siųsti laišką'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UniversalEmailModal;
