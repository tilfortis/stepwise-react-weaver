import React from 'react';
import { useAppContext } from '@/context/AppContext';

const Step6Success: React.FC = () => {
  const { state, dispatch } = useAppContext();

  const handleRestart = () => {
    dispatch({ type: 'RESET_WIZARD' });
  };

  const handleOpenRegister = () => {
    dispatch({ type: 'SET_VIEW', payload: 'register' });
  };

  const handleSavitarnos = () => {
    window.open('https://lpexpress.lt/history', '_blank');
  };

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <div className="text-center">
        <div className="mb-4">
          <span className="text-red-500 font-semibold">Scenarijus:</span>
          <span className="text-gray-700 font-medium ml-2">{state.selectedScenarioText}</span>
        </div>
        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
          <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-800">Sėkmingai išsiųsta!</h2>
        <p className="text-gray-500 mt-2 mb-6">Laiškas ir dokumentai buvo sėkmingai išsiųsti tiekėjui.</p>
      </div>
      <div className="mt-8 flex items-center justify-center space-x-4">
        <button onClick={handleOpenRegister} className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700">
          Mėginių registras
        </button>
        <button onClick={handleSavitarnos} className="bg-yellow-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-yellow-700">
          Savitarnos puslapis
        </button>
        <button onClick={handleRestart} className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700">
          Pradėti iš naujo
        </button>
      </div>
    </div>
  );
};

export default Step6Success;
