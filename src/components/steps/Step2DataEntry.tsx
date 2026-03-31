import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useAppContext } from '@/context/AppContext';
import { formatSupplierAddress } from '@/utils/helpers';
import type { Supplier, AnnexData } from '@/types';

const Step2DataEntry: React.FC = () => {
  const { state, dispatch, customAlert, nextSampleNumber } = useAppContext();
  const [sampleCount, setSampleCount] = useState(1);
  const [sampleNote, setSampleNote] = useState('');
  const [supplierQuery, setSupplierQuery] = useState('');
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [annexQuery, setAnnexQuery] = useState('');
  const [showAnnexDropdown, setShowAnnexDropdown] = useState(false);
  const [showSampleCount, setShowSampleCount] = useState(false);
  const autocompleteRef = useRef<HTMLDivElement>(null);
  const annexDropdownRef = useRef<HTMLDivElement>(null);

  const isElevatorScenario = state.selectedScenario?.startsWith('elevator-') ?? false;
  const hasSamples = state.selectedSamples.length > 0;

  // Lock supplier after first sample (for non-elevator scenarios)
  const lockedSupplier = !isElevatorScenario && hasSamples ? state.selectedSamples[0].supplier as Supplier : null;

  useEffect(() => {
    if (lockedSupplier && !isElevatorScenario) {
      setSupplierQuery(lockedSupplier.name);
      dispatch({ type: 'SET_TEMP_SUPPLIER', payload: lockedSupplier });
    }
  }, [lockedSupplier, isElevatorScenario, dispatch]);

  // Used annexes
  const usedAnnexNumbers = new Set(
    state.selectedSamples.filter((s) => s.annex?.nr).map((s) => String(s.annex.nr))
  );

  const filteredSuppliers = state.suppliers.filter((s) =>
    s.name.toUpperCase().includes(supplierQuery.toUpperCase())
  );

  const handleSelectSupplier = (supplier: Supplier) => {
    setSupplierQuery(supplier.name);
    dispatch({ type: 'SET_TEMP_SUPPLIER', payload: supplier });
    setShowAutocomplete(false);
    dispatch({ type: 'SET_TEMP_ANNEX', payload: null });
    setAnnexQuery('');
    setShowSampleCount(false);
  };

  const handleSelectAnnex = (annex: AnnexData) => {
    if (usedAnnexNumbers.has(String(annex.nr))) {
      customAlert('Šis priedas jau pridėtas. Pašalinkite jį iš sąrašo, jei norite pridėti dar kartą.');
      return;
    }
    setAnnexQuery(annex.nr);
    dispatch({ type: 'SET_TEMP_ANNEX', payload: annex.nr });
    setShowAnnexDropdown(false);
    setShowSampleCount(true);
  };

  const canAddSample = !!(
    state.tempSelectedSupplier &&
    state.tempSelectedAnnex &&
    (!isElevatorScenario || state.selectedElevator)
  );

  const handleAddSample = () => {
    if (!state.tempSelectedSupplier || !state.tempSelectedAnnex) return;
    if (isElevatorScenario && !state.selectedElevator) {
      customAlert('Pasirinkite elevatorių, iš kurio siunčiama.');
      return;
    }

    const annexes = state.tempSelectedSupplier.priedai || [];
    const annexData = annexes.find((a) => (a.nr || '') === state.tempSelectedAnnex);
    if (!annexData) return;

    const count = sampleCount || 1;
    const note = sampleNote.trim();
    const newSamples = [];

    for (let i = 0; i < count; i++) {
      newSamples.push({
        supplier: state.tempSelectedSupplier,
        annex: annexData,
        sampleNumber: nextSampleNumber(),
        groupIndex: i + 1,
        groupTotal: count,
        note,
      });
    }

    dispatch({ type: 'ADD_SAMPLES', payload: newSamples });

    // Reset form
    if (isElevatorScenario) {
      setSupplierQuery('');
      dispatch({ type: 'SET_TEMP_SUPPLIER', payload: null });
    }
    setAnnexQuery('');
    dispatch({ type: 'SET_TEMP_ANNEX', payload: null });
    setShowSampleCount(false);
    setSampleCount(1);
    setSampleNote('');
  };

  const handleRemoveSample = (index: number) => {
    dispatch({ type: 'REMOVE_SAMPLE', payload: index });
  };

  const handleElevatorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const raw = e.target.value;
    const selectedIdStr = raw.trim().toLowerCase();
    const elevator = state.elevators.find((el) => {
      const candidates = [el.kodas, el.code, el.isorinis_kodas, el.external_code, el.id, el.Id];
      return candidates.some((v) => v !== undefined && v !== null && String(v).trim().toLowerCase() === selectedIdStr);
    }) || null;
    dispatch({ type: 'SET_SELECTED_ELEVATOR', payload: elevator });
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setShowAutocomplete(false);
      }
      if (annexDropdownRef.current && !annexDropdownRef.current.contains(e.target as Node)) {
        setShowAnnexDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const currentAnnexes = state.tempSelectedSupplier?.priedai || [];
  const filteredAnnexes = currentAnnexes.filter((a) => {
    if (!annexQuery) return true;
    const txt = `${a.nr} ${a.date || a.data || ''} ${a.veisle || a.variety || ''}`;
    return txt.toUpperCase().includes(annexQuery.toUpperCase());
  });

  const supplierAddress = state.tempSelectedSupplier?.address;
  const addressDisplay = supplierAddress && typeof supplierAddress === 'object'
    ? formatSupplierAddress(supplierAddress)
    : '';

  const shippingFromName = isElevatorScenario
    ? state.selectedElevator?.pavadinimas || ''
    : lockedSupplier?.name || '';

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <div className="mb-4">
        <span className="text-red-500 font-semibold">Scenarijus:</span>
        <span className="text-gray-700 font-medium ml-2">{state.selectedScenarioText}</span>
      </div>

      <h2 className="text-xl font-semibold text-gray-700 mb-1">2. Duomenų įvedimas</h2>
      <p className="text-gray-500 mb-6">Sudarykite siunčiamų mėginių sąrašą. Galima pridėti kelis mėginius iš skirtingų tiekėjų.</p>

      {/* Samples list */}
      <div className="flex justify-between items-center mb-2">
        <h3 className={`text-lg font-medium text-gray-800 ${!hasSamples ? 'hidden' : ''}`}>Pridėti mėginiai:</h3>
        {hasSamples && (
          <div className="text-sm">
            <span className="font-medium text-gray-600">Siunčiama iš:</span>
            <span className="font-bold text-red-600 ml-1">{shippingFromName}</span>
          </div>
        )}
      </div>

      <div className="space-y-2 mb-6 border p-4 rounded-lg bg-gray-50 min-h-[60px]">
        {state.selectedSamples.length === 0 ? (
          <p className="text-gray-500">Mėginių sąrašas tuščias.</p>
        ) : (
          state.selectedSamples.map((sample, index) => (
            <div key={index} className="p-3 bg-white border border-gray-300 rounded-lg shadow-sm">
              <div className="flex justify-between items-start">
                <div className="text-sm">
                  <p className="font-bold text-gray-800">
                    {sample.supplier.name || (sample.supplier as Supplier).pavadinimas}
                    {sample.groupTotal > 1 && (
                      <span className="text-xs text-gray-500 font-normal ml-1">
                        ({sample.groupIndex}/{sample.groupTotal})
                      </span>
                    )}
                  </p>
                  <p className="text-gray-600">
                    Priedas: <span className="font-medium text-red-600">{sample.annex.nr}</span> | Veislė:{' '}
                    {sample.annex.veisle || sample.annex.variety || 'N/A'}
                  </p>
                </div>
                <button
                  onClick={() => handleRemoveSample(index)}
                  className="text-red-500 hover:text-red-700 font-semibold py-1 px-2 ml-4 flex-shrink-0"
                >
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

      {/* Add sample form */}
      <div className="space-y-6 border border-gray-200 p-4 rounded-lg">
        <h3 className="text-lg font-medium text-gray-800">Įtraukti naują mėginį į siuntą</h3>

        {/* Elevator selector */}
        {isElevatorScenario && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Iš kur siunčiama (Elevatorius)</label>
            <select
              onChange={handleElevatorChange}
              disabled={hasSamples}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">-- Pasirinkite --</option>
              {state.elevators.map((el) => (
                <option key={String(el.Id || el.kodas)} value={el.kodas || String(el.Id)}>
                  {el.pavadinimas}
                </option>
              ))}
            </select>
            {state.selectedElevator?.address && typeof state.selectedElevator.address === 'object' && (
              <div className="mt-2 text-sm text-gray-600 p-3 bg-gray-50 rounded-md border border-gray-200">
                <strong>Adresas:</strong> {formatSupplierAddress(state.selectedElevator.address)}
              </div>
            )}
          </div>
        )}

        {/* Supplier autocomplete */}
        <div className="relative" ref={autocompleteRef}>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {isElevatorScenario
              ? 'Iš kur atvežta (Tiekėjas)'
              : state.selectedScenario === 'office-vm'
              ? 'Tiekėjas (kieno mėginys)'
              : 'Iš kur siunčiama (Tiekėjas)'}
          </label>
          <input
            type="text"
            value={supplierQuery}
            onChange={(e) => {
              setSupplierQuery(e.target.value);
              setShowAutocomplete(true);
              dispatch({ type: 'SET_TEMP_SUPPLIER', payload: null });
              dispatch({ type: 'SET_TEMP_ANNEX', payload: null });
              setShowSampleCount(false);
            }}
            disabled={!!lockedSupplier && !isElevatorScenario}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="Pradėkite vesti ūkio pavadinimą..."
            autoComplete="off"
          />
          {showAutocomplete && supplierQuery && filteredSuppliers.length > 0 && (
            <div className="absolute z-20 w-full bg-white border border-gray-300 rounded-b-md shadow-lg max-h-60 overflow-auto">
              {filteredSuppliers.map((supplier) => (
                <div
                  key={String(supplier.Id || supplier.name)}
                  className="p-2.5 cursor-pointer hover:bg-gray-100 text-sm"
                  onClick={() => handleSelectSupplier(supplier)}
                >
                  <strong>{supplier.name.substring(0, supplierQuery.length)}</strong>
                  {supplier.name.substring(supplierQuery.length)}
                </div>
              ))}
            </div>
          )}
          {addressDisplay && (
            <div className="mt-2 text-sm text-gray-600 p-3 bg-gray-50 rounded-md border border-gray-200">
              <strong>Adresas:</strong> {addressDisplay}
            </div>
          )}
        </div>

        {/* Annex selector */}
        {state.tempSelectedSupplier && (
          <div className="relative" ref={annexDropdownRef}>
            <label className="block text-sm font-medium text-gray-700">Priedo numeris</label>
            <div className="relative mt-1">
              <input
                type="text"
                value={annexQuery}
                onChange={(e) => {
                  setAnnexQuery(e.target.value);
                  setShowAnnexDropdown(true);
                }}
                onFocus={() => setShowAnnexDropdown(true)}
                placeholder="Pasirinkite arba ieškokite..."
                autoComplete="off"
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a.75.75 0 01.53.22l3.5 3.5a.75.75 0 01-1.06 1.06L10 4.81 6.53 8.28a.75.75 0 01-1.06-1.06l3.5-3.5A.75.75 0 0110 3zm-3.72 9.28a.75.75 0 011.06 0L10 15.19l2.47-2.47a.75.75 0 111.06 1.06l-3.5 3.5a.75.75 0 01-1.06 0l-3.5-3.5a.75.75 0 010-1.06z" clipRule="evenodd" />
                </svg>
              </div>
              {showAnnexDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                  {filteredAnnexes.map((annex) => {
                    const isUsed = usedAnnexNumbers.has(String(annex.nr));
                    return (
                      <div
                        key={annex.nr}
                        className={`flex justify-between items-center w-full p-2 text-sm cursor-pointer border-b hover:bg-gray-100 ${
                          isUsed ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        onClick={() => handleSelectAnnex(annex)}
                      >
                        <span className="font-semibold text-red-500 w-1/4">{annex.nr}</span>
                        <span className="text-gray-600 w-1/4">
                          <strong className="font-medium">Priedo data:</strong> {annex.date || annex.data}
                        </span>
                        <span className="text-gray-600 w-1/4">
                          <strong className="font-medium">Kiekis:</strong> {annex.quantity || annex.kiekis}
                        </span>
                        <span className="text-gray-600 w-1/4">
                          <strong className="font-medium">Veislė:</strong> {annex.veisle || annex.variety || 'Nenurodyta'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {state.tempSelectedAnnex && (() => {
              const selectedAnnex = currentAnnexes.find((a) => a.nr === state.tempSelectedAnnex);
              if (!selectedAnnex) return null;
              return (
                <div className="mt-2 text-sm text-gray-600 p-3 bg-gray-50 rounded-md border border-gray-200">
                  <strong>Priedo data:</strong> {selectedAnnex.date || selectedAnnex.data} |{' '}
                  <strong>Kiekis:</strong> {selectedAnnex.quantity || selectedAnnex.kiekis} |{' '}
                  <strong>Veislė:</strong> {selectedAnnex.veisle || selectedAnnex.variety || 'Nenurodyta'}
                </div>
              );
            })()}
          </div>
        )}

        {/* Sample count */}
        {showSampleCount && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Mėginių skaičius</label>
            <input
              type="number"
              value={sampleCount}
              min={1}
              onChange={(e) => setSampleCount(parseInt(e.target.value, 10) || 1)}
              className="mt-1 block w-full max-w-xs px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}

        {/* Note */}
        <div>
          <label className="block text-sm font-medium text-gray-700">Pastaba</label>
          <textarea
            rows={2}
            value={sampleNote}
            onChange={(e) => setSampleNote(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="mt-4 text-right">
          <button
            onClick={handleAddSample}
            disabled={!canAddSample}
            className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            + Pridėti į sąrašą
          </button>
        </div>
      </div>

      <div className="mt-8 flex justify-between">
        <button
          onClick={() => dispatch({ type: 'SET_STEP', payload: 1 })}
          className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300"
        >
          Atgal
        </button>
        <button
          onClick={() => dispatch({ type: 'SET_STEP', payload: 3 })}
          disabled={state.selectedSamples.length === 0}
          className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400"
        >
          Toliau
        </button>
      </div>
    </div>
  );
};

export default Step2DataEntry;
