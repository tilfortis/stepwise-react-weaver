import React from 'react';
import { useAppContext } from '@/context/AppContext';

const Header: React.FC = () => {
  const { state, dispatch } = useAppContext();

  const handleOpenRegister = () => {
    dispatch({ type: 'SET_VIEW', payload: 'register' });
  };

  const handleGoStart = () => {
    dispatch({ type: 'SET_STEP', payload: 1 });
  };

  if (state.view !== 'process') return null;

  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 256 256" className="text-blue-600 mr-3">
          <path fill="currentColor" d="M216 72h-12.82A63.95 63.95 0 0 0 89.67 48.27L72.24 35.84A8 8 0 0 0 60.27 32H40a8 8 0 0 0 0 16h17.73l17.43 12.43A64.12 64.12 0 0 0 80 128a63.38 63.38 0 0 0 4.28 22.88a32 32 0 1 0 15.44 15.44A64 64 0 0 0 216 136V80a8 8 0 0 0-8-8M56 200a16 16 0 1 1 16 16a16 16 0 0 1-16-16m152-72h-72a56 56 0 0 1-52.2-35.34A56.24 56.24 0 0 1 136 80h72Z" />
        </svg>
        <h1 className="text-2xl font-bold text-gray-800">Mėginių Siuntimo Procesas</h1>
      </div>
      <div className="space-x-2">
        <button
          onClick={handleOpenRegister}
          className="bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Mėginių registras
        </button>
        <button
          onClick={handleGoStart}
          className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
        >
          Į pradžią
        </button>
      </div>
    </div>
  );
};

export default Header;
