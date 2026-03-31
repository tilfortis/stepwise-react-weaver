import React, { useState } from 'react';
import { useAppContext } from '@/context/AppContext';

const Step2Manual: React.FC = () => {
  const { state, dispatch, customAlert, nextSampleNumber } = useAppContext();
  const [supplier, setSupplier] = useState('');
  const [annex, setAnnex] = useState('');
  const [variety, setVariety] = useState('');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');

  const hasSamples = state.selectedSamples.length > 0;
  const isSupplierLocked = hasSamples;

  const handleAdd = () => {
    const supplierVal = supplier.trim();
    const annexVal = annex.trim();
    if (!supplierVal || !annexVal) {
      customAlert('Tiekėjas ir Sutarties Priedas yra privalomi laukai.');
      return;
    }

    dispatch({
      type: 'ADD_SAMPLES',
      payload: [
        {
          isManual: true,
          supplier: { name: supplierVal },
          annex: { nr: annexVal, veisle: variety.trim(), quantity: quantity.trim() },
          sampleNumber: nextSampleNumber(),
          groupIndex: 1,
          groupTotal: 1,
          note: note.trim(),
        },
      ],
    });

    setAnnex('');
    setVariety('');
    setQuantity('');
    setNote('');
  };

  const handleRemove = (index: number) => {
    dispatch({ type: 'REMOVE_SAMPLE', payload: index });
  };

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <div className="mb-4">
        <span className="text-red-500 font-semibold">Scenarijus:</span>
        <span className="text-gray-700 font-medium ml-2">Rankinis būdas (kai sutarties nėra DB)</span>
      </div>

      <h2 className="text-xl font-semibold text-gray-700 mb-1">2. Duomenų įvedimas (Rankinis)</h2>
      <p className="text-gray-500 mb-6">Rankiniu būdu įveskite visą mėginio informaciją.</p>

      {hasSamples && <h3 className="text-lg font-medium text-gray-800 mb-2">Pridėti mėginiai:</h3>}
      <div className="space-y-2 mb-6 border p-4 rounded-lg bg-gray-50 min-h-[60px]">
        {state.selectedSamples.length === 0 ? (
          <p className="text-gray-500">Mėginių sąrašas tuščias.</p>
        ) : (
          state.selectedSamples.map((sample, index) => (
            <div key={index} className="p-3 bg-white border border-gray-300 rounded-lg shadow-sm">
              <div className="flex justify-between items-start">
                <div className="text-sm">
                  <p className="font-bold text-gray-800">{sample.supplier.name}</p>
                  <p className="text-gray-600">
                    Priedas: <span className="font-medium text-red-600">{sample.annex.nr}</span> | Veislė: {sample.annex.veisle || 'N/A'}
                  </p>
                </div>
                <button onClick={() => handleRemove(index)} className="text-red-500 hover:text-red-700 font-semibold py-1 px-2 ml-4 flex-shrink-0">
                  × Pašalinti
                </button>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-200 text-sm">
                <p className="font-semibold text-blue-700">Mėginio Nr: {sample.sampleNumber}</p>
                {sample.note && (
                  <p className="text-xs text-gray-500 mt-1">
                    <span className="font-medium">Pastaba:</span> {sample.note}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="space-y-4 border border-gray-200 p-4 rounded-lg">
        <div>
          <label className="block text-sm font-medium text-gray-700">Tiekėjas (Iš kur siunčiama)</label>
          <input
            type="text"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            disabled={isSupplierLocked}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Sutarties Priedas</label>
          <input
            type="text"
            value={annex}
            onChange={(e) => setAnnex(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Veislė</label>
          <input
            type="text"
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Kiekis (t)</label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Pastaba</label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div className="mt-4 text-right">
          <button
            onClick={handleAdd}
            className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            + Pridėti į sąrašą
          </button>
        </div>
      </div>

      <div className="mt-8 flex justify-between">
        <button onClick={() => dispatch({ type: 'SET_STEP', payload: 1 })} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300">
          Atgal
        </button>
        <button
          onClick={() => dispatch({ type: 'SET_STEP', payload: 3 })}
          disabled={state.selectedSamples.length === 0}
          className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
        >
          Toliau
        </button>
      </div>
    </div>
  );
};

export default Step2Manual;
