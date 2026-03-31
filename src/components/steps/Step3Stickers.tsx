import React from 'react';
import { useAppContext } from '@/context/AppContext';
import LithuanianDatePicker from '@/components/LithuanianDatePicker';
import { formatDateLithuanian } from '@/utils/helpers';

const Step3Stickers: React.FC = () => {
  const { state, dispatch } = useAppContext();

  const dateText = state.pickupDate
    ? formatDateLithuanian(new Date(state.pickupDate))
    : formatDateLithuanian(new Date());

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <div className="mb-4">
        <span className="text-red-500 font-semibold">Scenarijus:</span>
        <span className="text-gray-700 font-medium ml-2">{state.selectedScenarioText}</span>
      </div>

      <h2 className="text-xl font-semibold text-gray-700 mb-1">3. Lipdukai Mėginiams</h2>
      <p className="text-gray-500 mb-6">Patikrinkite sugeneruotus lipdukus ir nustatykite paėmimo datą.</p>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 font-bold">Paėmimo data:</label>
        <LithuanianDatePicker
          value={state.pickupDate}
          onChange={(val) => dispatch({ type: 'SET_PICKUP_DATE', payload: val })}
        />
      </div>

      <div className="space-y-8">
        {state.selectedSamples.map((sample, index) => {
          let groupIndicator = '';
          if (sample.groupTotal > 1) {
            groupIndicator = ` (${sample.groupIndex}/${sample.groupTotal})`;
          }
          const quantityValue = sample.annex.quantity || sample.annex.kiekis || 'N/A';

          return (
            <div key={index} className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
              <h3 className="text-center text-lg font-bold text-gray-800 mb-3 border-b pb-2">
                Mėginio Lipdukas #{index + 1}{groupIndicator}
              </h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <span className="font-semibold text-gray-600">Mėginio Nr:</span>
                  <span className="ml-2 text-blue-700 font-bold">{sample.sampleNumber}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Data:</span>
                  <span className="ml-2">{dateText}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Tiekėjas:</span>
                  <span className="ml-2">{sample.supplier.name}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Priedo Nr:</span>
                  <span className="ml-2 text-red-600 font-medium">{sample.annex.nr}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Veislė:</span>
                  <span className="ml-2">{sample.annex.veisle || sample.annex.variety || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-600">Kiekis:</span>
                  <span className="ml-2">{quantityValue}</span>
                </div>
                {sample.note && (
                  <div className="col-span-2">
                    <span className="font-semibold text-gray-600">Pastaba:</span>
                    <span className="ml-2">{sample.note}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex justify-between">
        <button onClick={() => dispatch({ type: 'SET_STEP', payload: 2 })} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300">
          Atgal
        </button>
        <button onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })} className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700">
          Toliau
        </button>
      </div>
    </div>
  );
};

export default Step3Stickers;
