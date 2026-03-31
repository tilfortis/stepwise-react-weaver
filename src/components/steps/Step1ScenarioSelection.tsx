import React, { useCallback } from 'react';
import { useAppContext } from '@/context/AppContext';
import { fetchSuppliers, fetchElevators, fetchLatestSampleNumber } from '@/services/api';
import { tokenHasInvalidChars } from '@/utils/helpers';
import Spinner from '@/components/Spinner';
import type { ScenarioValue } from '@/types';

const SCENARIOS: { value: ScenarioValue; label: string; isManual?: boolean }[] = [
  { value: 'farm-vm', label: 'Ūkis → Viking Malt (VM)' },
  { value: 'farm-biliunai', label: 'Ūkis → BILIŪNAI Elevatorius' },
  { value: 'elevator-vm', label: 'Elevatorius → Viking Malt (VM)' },
  { value: 'elevator-biliunai', label: 'Elevatorius → BILIŪNAI Elevatorius' },
  { value: 'elevator-office', label: 'Elevatorius → Ofisas' },
  { value: 'office-vm', label: 'Ofisas → Viking Malt (VM)' },
  { value: 'manual', label: 'Rankinis būdas (kai sutarties nėra DB)', isManual: true },
];

const Step1ScenarioSelection: React.FC = () => {
  const { state, dispatch, customAlert } = useAppContext();

  const scenarioChosen = !!state.selectedScenario;
  const tokenVal = state.authToken;
  const tokenInvalid = tokenHasInvalidChars(tokenVal);
  const isManual = state.selectedScenario === 'manual';
  const canProceed = isManual ? scenarioChosen : scenarioChosen && !!tokenVal && !tokenInvalid;

  const handleScenarioChange = (value: ScenarioValue, label: string) => {
    if (state.selectedSamples.length > 0 && state.selectedScenario && state.selectedScenario !== value) {
      dispatch({ type: 'CLEAR_SAMPLES' });
    }
    dispatch({ type: 'SET_SCENARIO', payload: { value, text: label } });
  };

  const handleTokenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_AUTH_TOKEN', payload: e.target.value.trim() });
  };

  const handleSaveToken = () => {
    if (tokenVal) {
      localStorage.setItem('authToken', tokenVal);
      customAlert('Prieigos raktas išsaugotas.');
    } else {
      customAlert('Įveskite prieigos raktą prieš išsaugant.');
    }
  };

  const handleNext = useCallback(async () => {
    if (!state.selectedScenario) return;

    if (state.selectedScenario === 'manual') {
      try {
        await fetchLatestSampleNumber(state.authToken).then((res) => {
          dispatch({ type: 'SET_SAMPLE_SEQUENCE', payload: res });
        });
      } catch {
        // continue with defaults
      }
      dispatch({ type: 'SET_STEP', payload: 2 });
      return;
    }

    if (tokenHasInvalidChars(tokenVal)) {
      customAlert('Rakte negalima lietuviškų raidžių!');
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      const isElevator = state.selectedScenario.startsWith('elevator-');

      if (isElevator) {
        const elevators = await fetchElevators(state.authToken, state.selectedScenario);
        dispatch({ type: 'SET_ELEVATORS', payload: elevators });
      }

      const suppliers = await fetchSuppliers(state.authToken, state.selectedScenario);
      dispatch({ type: 'SET_SUPPLIERS', payload: suppliers });

      const seqData = await fetchLatestSampleNumber(state.authToken);
      dispatch({ type: 'SET_SAMPLE_SEQUENCE', payload: seqData });

      dispatch({ type: 'SET_STEP', payload: 2 });
    } catch (e) {
      const msg = (e instanceof Error && e.message) || 'Nepavyko užkrauti duomenų. Patikrinkite prieigos raktą ir bandykite dar kartą.';
      customAlert(msg);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.selectedScenario, state.authToken, tokenVal, dispatch, customAlert]);

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <h2 className="text-xl font-semibold text-gray-700 mb-1">1. Scenarijaus Pasirinkimas</h2>
      <p className="text-gray-500 mb-6">Pasirinkite mėginio siuntimo scenarijų.</p>

      <div className="space-y-3">
        {SCENARIOS.map((s) => (
          <label
            key={s.value}
            className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
              s.isManual ? 'hover:bg-amber-50 hover:border-amber-500' : 'hover:bg-blue-50 hover:border-blue-500'
            } ${state.selectedScenario === s.value ? (s.isManual ? 'bg-amber-50 border-amber-500' : 'bg-blue-50 border-blue-500') : ''}`}
          >
            <input
              type="radio"
              name="scenario"
              value={s.value}
              checked={state.selectedScenario === s.value}
              onChange={() => handleScenarioChange(s.value, s.label)}
              className={`h-5 w-5 border-gray-300 ${s.isManual ? 'text-amber-600 focus:ring-amber-500' : 'text-blue-600 focus:ring-blue-500'}`}
            />
            <span className="ml-4 text-gray-800 font-medium">{s.label}</span>
          </label>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor="auth-token" className="block text-sm font-medium text-gray-700">
          Prieigos raktas
        </label>
        <div className="mt-1 flex gap-2">
          <input
            type="password"
            id="auth-token"
            value={state.authToken}
            onChange={handleTokenChange}
            className={`flex-1 px-3 py-2 bg-white border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
              tokenInvalid ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Įveskite raktą duomenų užklausai"
          />
          <button
            type="button"
            onClick={handleSaveToken}
            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
          >
            Išsaugoti
          </button>
        </div>
      </div>

      <div className="mt-8 text-right">
        <button
          onClick={handleNext}
          disabled={!canProceed || state.isLoading}
          className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Toliau
        </button>
        {state.isLoading && (
          <span className="inline-flex items-center ml-3 text-blue-600">
            <Spinner />
            <span className="ml-2">Kraunama...</span>
          </span>
        )}
      </div>
    </div>
  );
};

export default Step1ScenarioSelection;
