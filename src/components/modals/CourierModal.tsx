import React, { useState, useEffect } from 'react';
import { useAppContext } from '@/context/AppContext';
import { fetchCourierPackages, submitCourierCall } from '@/services/api';
import Spinner from '@/components/Spinner';
import type { CourierPackage } from '@/types';

const CourierModal: React.FC = () => {
  const { state, dispatch, customAlert } = useAppContext();
  const [packages, setPackages] = useState<CourierPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [calling, setCalling] = useState(false);
  const [selectedId, setSelectedId] = useState('');

  const isOpen = state.modal.type === 'courier';

  useEffect(() => {
    if (!isOpen || !state.authToken) return;
    setLoading(true);
    fetchCourierPackages(state.authToken)
      .then((pkgs) => {
        setPackages(pkgs);
        if (pkgs.length > 0) setSelectedId(pkgs[0].idRef);
      })
      .catch(() => setPackages([]))
      .finally(() => setLoading(false));
  }, [isOpen, state.authToken]);

  if (!isOpen) return null;

  const handleClose = () => {
    dispatch({ type: 'HIDE_MODAL' });
  };

  const handleCall = async () => {
    if (!selectedId) {
      customAlert('Pasirinkite siuntą.');
      return;
    }
    setCalling(true);
    try {
      await submitCourierCall(state.authToken, selectedId);
      customAlert('Kurjeris sėkmingai iškviestas!');
      dispatch({ type: 'HIDE_MODAL' });
    } catch {
      customAlert('Nepavyko iškviesti kurjerio. Bandykite dar kartą.');
    } finally {
      setCalling(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[70] flex items-center justify-center">
      <div className="relative mx-auto p-6 border w-full max-w-lg shadow-lg rounded-xl bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Iškviesti kurjerį</h3>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <Spinner />
            <span className="ml-2 text-sm text-gray-600">Kraunami paketai...</span>
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nėra siuntų, kurioms galima iškviesti kurjerį.
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pasirinkite siuntą</label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {packages.map((p) => (
                  <option key={p.idRef} value={p.idRef}>
                    {p.barcode} (ID: {p.idRef})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end space-x-3">
          <button onClick={handleClose} className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300">
            Atšaukti
          </button>
          <button
            onClick={handleCall}
            disabled={packages.length === 0 || calling}
            className="px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {calling && <Spinner />}
            {calling ? 'Kviečiama...' : 'Iškviesti kurjerį'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CourierModal;
