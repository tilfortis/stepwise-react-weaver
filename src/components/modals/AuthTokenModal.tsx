import React, { useState } from 'react';
import { useAppContext } from '@/context/AppContext';

const AuthTokenModal: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [token, setToken] = useState('');

  if (state.authToken) return null;

  const handleSave = () => {
    const trimmed = token.trim();
    if (!trimmed) return;
    localStorage.setItem('authToken', trimmed);
    dispatch({ type: 'SET_AUTH_TOKEN', payload: trimmed });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[80] flex items-center justify-center">
      <div className="relative mx-auto p-6 border w-full max-w-md shadow-lg rounded-xl bg-white">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Prieigos raktas</h3>
        <p className="text-sm text-gray-600 mb-4">
          Įveskite prieigos raktą, kad galėtumėte naudotis sistema.
        </p>
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          placeholder="Įveskite prieigos raktą..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 mb-4"
          autoFocus
        />
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={!token.trim()}
            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Išsaugoti
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthTokenModal;
