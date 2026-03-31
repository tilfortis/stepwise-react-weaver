import React, { useEffect, useState, useCallback } from 'react';
import { useAppContext } from '@/context/AppContext';
import { generateLabel } from '@/services/api';
import { validatePhoneNumber, validatePostalCode, formatDateLithuanian, formatSupplierAddress } from '@/utils/helpers';
import Spinner from '@/components/Spinner';
import type { Supplier, RecipientDetails, SamplePayloadItem, GenerateLabelPayload } from '@/types';

function getRecipientDetails(scenario: string | null): RecipientDetails {
  switch (scenario) {
    case 'farm-vm':
    case 'elevator-vm':
    case 'office-vm':
      return { name: 'UAB Viking Malt', contact: 'Lina', address: 'Pramonės g. 2, Panevėžio apskr., LT-35289, Lietuva', phone: '+370 612 47606' };
    case 'elevator-biliunai':
    case 'farm-biliunai':
      return { name: 'Biliūnų Elevatorius', contact: 'Žydrė', address: 'Biliūnų k. 7, Biliūnų k., Baisogalos sen., Radviliškio r. sav., Šiaulių apskr., LT-82331, Lithuania', phone: '+370 612 68295' };
    case 'elevator-office':
      return { name: 'UAB "Baltijos javai" (Ofisas)', contact: 'Renata Bernotienė', address: 'Brastos g. 24A-1, Kauno m., Kauno m. sav., Kauno apskr., LT-47185, Lietuva', phone: '+370 698 58747' };
    default:
      return { name: '', contact: '', address: '', phone: '' };
  }
}

const Step4Shipment: React.FC = () => {
  const { state, dispatch, customAlert, customConfirm } = useAppContext();
  const [isGenerating, setIsGenerating] = useState(false);
  const [manualRecipientSelect, setManualRecipientSelect] = useState('');

  const isManual = state.selectedScenario === 'manual';
  const isElevatorScenario = state.selectedScenario?.startsWith('elevator-') ?? false;

  // Auto-fill shipment form on mount
  useEffect(() => {
    if (isManual) return;
    const form = { ...state.shipmentForm };
    let changed = false;

    if (state.selectedScenario === 'office-vm') {
      if (!form.shipCity) { form.shipCity = 'Kaunas'; changed = true; }
      if (!form.shipStreet) { form.shipStreet = 'Brastos g. 24A'; changed = true; }
      if (!form.shipBuilding) { form.shipBuilding = '1'; changed = true; }
      if (!form.shipPostal) { form.shipPostal = '47185'; changed = true; }
      if (!form.shipName) { form.shipName = 'Renata Bernotienė'; changed = true; }
      if (!form.shipPhone) { form.shipPhone = '+37069858747'; changed = true; }
    } else if (isElevatorScenario && state.selectedElevator) {
      if (!form.shipCity && state.selectedElevator.miestas) { form.shipCity = state.selectedElevator.miestas; changed = true; }
      if (!form.shipStreet && state.selectedElevator.gatve) { form.shipStreet = state.selectedElevator.gatve; changed = true; }
      if (!form.shipBuilding && state.selectedElevator.pastato_nr) { form.shipBuilding = state.selectedElevator.pastato_nr; changed = true; }
      if (!form.shipPostal && state.selectedElevator.pasto_kodas) { form.shipPostal = state.selectedElevator.pasto_kodas; changed = true; }
      if (!form.shipName) { form.shipName = state.selectedElevator.pavadinimas || ''; changed = true; }
    } else if (state.selectedSamples.length > 0) {
      const supplier = state.selectedSamples[0].supplier as Supplier;
      if (!form.shipCity && supplier.miestas) { form.shipCity = supplier.miestas; changed = true; }
      if (!form.shipStreet && supplier.gatve) { form.shipStreet = supplier.gatve; changed = true; }
      if (!form.shipBuilding && supplier.pastato_nr) { form.shipBuilding = supplier.pastato_nr; changed = true; }
      if (!form.shipPostal && supplier.pasto_kodas) { form.shipPostal = supplier.pasto_kodas; changed = true; }
    }

    // Auto-calculate weight and parts
    const pieces = state.selectedSamples.length || 0;
    if (pieces) {
      form.shipWeight = String(pieces * 2);
      form.shipParts = String(pieces);
      changed = true;
    }

    if (changed) dispatch({ type: 'SET_SHIPMENT_FORM', payload: form });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Recipient details
  const recipient = isManual
    ? (() => {
        switch (manualRecipientSelect) {
          case 'biliunai': return getRecipientDetails('farm-biliunai');
          case 'viking_malt': return getRecipientDetails('farm-vm');
          case 'ofisas': return getRecipientDetails('elevator-office');
          default: return { name: '', contact: '', address: '', phone: '' };
        }
      })()
    : getRecipientDetails(state.selectedScenario);

  // Pickup info
  const pickupName = (() => {
    if (isManual && state.selectedSamples.length > 0) return state.selectedSamples[0].supplier.name;
    if (state.selectedScenario === 'office-vm') return 'UAB "Baltijos javai" (Ofisas)';
    if (isElevatorScenario && state.selectedElevator) return state.selectedElevator.pavadinimas;
    if (state.selectedSamples.length > 0) return state.selectedSamples[0].supplier.name;
    return '';
  })();

  const pickupAddress = (() => {
    if (state.selectedScenario === 'office-vm') return 'Brastos g. 24A-1, Kauno m., Kauno m. sav., Kauno apskr., LT-47185, Lietuva';
    if (isElevatorScenario && state.selectedElevator) {
      return [state.selectedElevator.gatve, state.selectedElevator.pastato_nr, state.selectedElevator.miestas, state.selectedElevator.pasto_kodas].filter(Boolean).join(', ');
    }
    if (state.selectedSamples.length > 0) {
      const addr = (state.selectedSamples[0].supplier as Supplier).address;
      if (addr && typeof addr === 'object') return formatSupplierAddress(addr);
    }
    return '';
  })();

  const handleFormChange = (field: keyof typeof state.shipmentForm, value: string) => {
    dispatch({ type: 'SET_SHIPMENT_FORM', payload: { [field]: value } });
  };

  const handleManualRecipientChange = (value: string) => {
    setManualRecipientSelect(value);
    if (value) {
      let fakeScenario = '';
      switch (value) {
        case 'biliunai': fakeScenario = 'farm-biliunai'; break;
        case 'viking_malt': fakeScenario = 'farm-vm'; break;
        case 'ofisas': fakeScenario = 'elevator-office'; break;
      }
      const r = getRecipientDetails(fakeScenario);
      dispatch({
        type: 'SET_MANUAL_RECIPIENT',
        payload: { key: value as 'biliunai' | 'viking_malt' | 'ofisas', name: r.name, address: r.address, contact: r.contact, phone: r.phone },
      });
    } else {
      dispatch({ type: 'SET_MANUAL_RECIPIENT', payload: { key: null, name: null, address: null, contact: null, phone: null } });
    }
  };

  const buildPayload = useCallback((): GenerateLabelPayload => {
    const formattedDate = state.pickupDate;

    const annexCounts = new Map<string, number>();
    state.selectedSamples.forEach((s) => {
      const nr = s.annex?.nr ? String(s.annex.nr) : null;
      if (nr) annexCounts.set(nr, (annexCounts.get(nr) || 0) + 1);
    });

    const annexIndexCounters = new Map<string, number>();
    const samplesPayload: SamplePayloadItem[] = state.selectedSamples.map((sample) => {
      const annexNr = sample.annex?.nr ? String(sample.annex.nr) : null;
      let perAnnexIndex = 1;
      if (annexNr) {
        const current = (annexIndexCounters.get(annexNr) || 0) + 1;
        annexIndexCounters.set(annexNr, current);
        perAnnexIndex = current;
      }
      const totalForAnnex = annexNr ? Number(annexCounts.get(annexNr) || 1) : 1;
      const sampleCountDisplay = totalForAnnex > 1 ? `${perAnnexIndex}/${totalForAnnex}` : '1';

      const suppAddr = sample.supplier && typeof (sample.supplier as Supplier).address === 'string'
        ? (sample.supplier as Supplier).address as string
        : sample.supplier && (sample.supplier as Supplier).address && typeof (sample.supplier as Supplier).address === 'object'
        ? JSON.stringify((sample.supplier as Supplier).address)
        : '';

      return {
        sampleNumber: sample.sampleNumber,
        pickupDate: formattedDate,
        supplierId: sample.supplier ? ((sample.supplier as Supplier).Id ?? (sample.supplier as Supplier).id ?? null) : null,
        annexId: sample.annex ? (sample.annex.Id ?? sample.annex.id ?? null) : null,
        annex: sample.annex?.nr || null,
        quantity: sample.annex?.quantity || sample.annex?.kiekis || '',
        variety: sample.annex?.veisle || sample.annex?.variety || '',
        sampleCount: perAnnexIndex,
        annexTotalCount: totalForAnnex,
        sampleCountDisplay,
        note: sample.note || '',
        supplierName: sample.supplier?.name || '',
        supplierAddress: suppAddr as string,
      };
    });

    const supplierIdsSet = new Set(
      state.selectedSamples
        .map((s) => (s.supplier ? ((s.supplier as Supplier).Id ?? (s.supplier as Supplier).id) : null))
        .filter((v) => v !== null && v !== undefined)
    );

    return {
      scenario: state.selectedScenario!,
      isElevatorScenario,
      elevatorId: isElevatorScenario && state.selectedElevator
        ? (state.selectedElevator.kodas ?? state.selectedElevator.code ?? state.selectedElevator.Id ?? null)
        : null,
      pickupDate: formattedDate,
      manualRecipientKey: state.manualRecipient.key,
      manualRecipientName: state.manualRecipient.name,
      manualRecipientAddress: state.manualRecipient.address,
      manualRecipientContact: state.manualRecipient.contact,
      manualRecipientPhone: state.manualRecipient.phone,
      shipment: state.shipmentForm,
      samples: samplesPayload,
      multipleSuppliers: !isElevatorScenario && supplierIdsSet.size > 1,
      fromElevator: isElevatorScenario,
    };
  }, [state, isElevatorScenario]);

  const handleGenerateLabel = () => {
    if (isManual && !manualRecipientSelect) {
      customAlert('Pasirinkite gavėją (Kur pristatyti mėginį).');
      return;
    }

    const phoneVal = state.shipmentForm.shipPhone.trim();
    if (phoneVal) {
      const pv = validatePhoneNumber(phoneVal);
      if (!pv.isValid) { customAlert(pv.message); return; }
    }

    const requiredFields: { key: keyof typeof state.shipmentForm; label: string }[] = [
      { key: 'shipCity', label: 'Miestas' },
      { key: 'shipStreet', label: 'Gatvė' },
      { key: 'shipPostal', label: 'Pašto kodas' },
      { key: 'shipPhone', label: 'Telefono Nr.' },
    ];
    const missing = requiredFields.filter(({ key }) => !state.shipmentForm[key]?.trim());
    if (missing.length > 0) {
      customAlert('Užpildykite visus privalomus laukus: ' + missing.map((m) => m.label).join(', '));
      return;
    }

    const postalVal = state.shipmentForm.shipPostal.trim();
    if (postalVal) {
      const pcv = validatePostalCode(postalVal);
      if (!pcv.isValid) { customAlert(pcv.message); return; }
    }

    if (!state.pickupDate) {
      customAlert('Nurodykite paėmimo datą (3 žingsnyje).');
      dispatch({ type: 'SET_STEP', payload: 3 });
      return;
    }

    const dateObj = new Date(state.pickupDate);
    const formattedDate = dateObj.toLocaleDateString('lt-LT');
    const confirmMessage = `Ar tikrai norite generuoti siuntos etiketę?<br><br><span style="color: red; font-weight: bold;">Kurjeris bus iškviestas ${formattedDate}</span>`;

    customConfirm(confirmMessage, async (confirmed) => {
      if (!confirmed) return;
      setIsGenerating(true);
      try {
        const payload = buildPayload();
        await generateLabel(state.authToken, payload);
        dispatch({ type: 'SET_OMNIVA_GENERATED', payload: true });
      } catch (err) {
        console.error('Nepavyko sukurti siuntos lipduko:', err);
        customAlert('Serverio arba nurodytų duomenų klaida, nepavyko sukurti siuntos lipduko.');
      } finally {
        setIsGenerating(false);
      }
    });
  };

  const handleManualLabel = async () => {
    if (!state.pickupDate) {
      customAlert('Nurodykite paėmimo datą (3 žingsnyje).');
      return;
    }

    setIsGenerating(true);
    try {
      const payload = buildPayload();
      payload.scenario = 'manual-only-label';
      await generateLabel(state.authToken, payload);
      dispatch({ type: 'SET_OMNIVA_GENERATED', payload: true });
      dispatch({ type: 'SET_MANUAL_ONLY_LABEL', payload: true });
      dispatch({ type: 'SET_STEP', payload: 5 });
    } catch (err) {
      console.error('Nepavyko sugeneruoti siuntos etiketės:', err);
      customAlert('Serverio arba nurodytų duomenų klaida, nepavyko sugeneruoti siuntos etiketės.');
    } finally {
      setIsGenerating(false);
    }
  };

  const phoneValidation = state.shipmentForm.shipPhone ? validatePhoneNumber(state.shipmentForm.shipPhone) : { isValid: true, message: '' };
  const postalValidation = state.shipmentForm.shipPostal ? validatePostalCode(state.shipmentForm.shipPostal) : { isValid: true, message: '' };

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <div className="mb-4">
        <span className="text-red-500 font-semibold">Scenarijus:</span>
        <span className="text-gray-700 font-medium ml-2">{state.selectedScenarioText}</span>
      </div>

      <h2 className="text-xl font-semibold text-gray-700 mb-1">4. Siuntos Užsakymas</h2>
      <p className="text-gray-500 mb-4">Pasirinkite paėmimo datą ir sugeneruokite siuntos lipduką.</p>

      <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <span className="text-blue-600 font-semibold">Paėmimo data:</span>
        <span className="text-blue-800 font-medium ml-2">{state.pickupDate ? formatDateLithuanian(new Date(state.pickupDate)) : '–'}</span>
      </div>

      <div className="border-2 border-dashed rounded-lg p-4 bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 mb-4 pb-4 border-b">
          <div>
            <h3 className="text-lg font-semibold text-blue-600">Mėginys bus paimtas iš:</h3>
            <div className="mt-2 text-gray-800 text-sm">
              <p className="font-bold">{pickupName}</p>
              <p>{pickupAddress}</p>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-red-600">Kur pristatyti mėginį</h3>
            {isManual && (
              <div className="mt-2">
                <label className="block text-sm font-medium text-gray-700">Pasirinkite gavėją:</label>
                <select
                  value={manualRecipientSelect}
                  onChange={(e) => handleManualRecipientChange(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="" disabled>-- Pasirinkite --</option>
                  <option value="biliunai">BILIŪNAI Elevatorius</option>
                  <option value="viking_malt">Viking Malt (VM)</option>
                  <option value="ofisas">Ofisas</option>
                </select>
              </div>
            )}
            {(recipient.name || !isManual) && (
              <div className="mt-2 text-gray-800 text-sm">
                <p className="font-bold">{recipient.name}</p>
                <p>Adresas: {recipient.address}</p>
                <p>Kontaktinis asmuo: {recipient.contact}</p>
                <p>Tel.: {recipient.phone}</p>
              </div>
            )}
          </div>
        </div>

        <div className="mb-4 pb-4 border-b">
          <h3 className="text-lg font-semibold text-gray-700">Siunčiami mėginiai:</h3>
          <ul className="list-disc list-inside mt-2 text-sm text-gray-800 space-y-1">
            {state.selectedSamples.map((sample, i) => (
              <li key={i}>
                <strong>{sample.sampleNumber}</strong> — {sample.supplier.name} — Priedas: {sample.annex.nr}
                {sample.note && <span className="text-gray-500"> ({sample.note})</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="text-center mb-4 border-b pb-4">
          <h4 className="text-md font-semibold text-red-600 mb-4">Informacija kurjeriui iš kur paimti mėginį</h4>
          <div className="mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              {([
                { key: 'shipCity' as const, label: 'Miestas' },
                { key: 'shipStreet' as const, label: 'Gatvė' },
                { key: 'shipBuilding' as const, label: 'Pastato nr.' },
                { key: 'shipPostal' as const, label: 'Pašto kodas' },
                { key: 'shipName' as const, label: 'Vardas' },
                { key: 'shipPhone' as const, label: 'Telefono Nr.' },
                { key: 'shipWeight' as const, label: 'Siuntos svoris, kg' },
                { key: 'shipParts' as const, label: 'Dalių skaičius, vnt.' },
              ]).map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 text-left">{label}</label>
                  <input
                    type="text"
                    value={state.shipmentForm[key]}
                    onChange={(e) => handleFormChange(key, e.target.value)}
                    className={`mt-1 block w-full px-3 py-2 bg-white border rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                      key === 'shipPhone' && !phoneValidation.isValid ? 'border-red-500' : key === 'shipPostal' && !postalValidation.isValid ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {key === 'shipPhone' && !phoneValidation.isValid && state.shipmentForm.shipPhone && (
                    <div className="mt-1 text-sm text-red-600">{phoneValidation.message}</div>
                  )}
                  {key === 'shipPostal' && !postalValidation.isValid && state.shipmentForm.shipPostal && (
                    <div className="mt-1 text-sm text-red-600">{postalValidation.message}</div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-center gap-4">
              {!state.omnivaGenerated && (
                <button
                  onClick={handleGenerateLabel}
                  disabled={isGenerating}
                  className="bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 whitespace-nowrap"
                >
                  Generuoti LP Express etiketę
                </button>
              )}
              {isManual && !state.omnivaGenerated && (
                <button
                  onClick={handleManualLabel}
                  disabled={isGenerating}
                  className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 whitespace-nowrap"
                >
                  Siųsti be kurjerio
                </button>
              )}
            </div>

            {isGenerating && (
              <div className="mt-4 flex justify-center items-center text-blue-600">
                <Spinner />
                <span className="ml-2">Generuojama...</span>
              </div>
            )}

            {state.omnivaGenerated && (
              <div className="mt-3 text-sm font-semibold text-green-600 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Etiketė sėkmingai sugeneruota!</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-between">
        <button onClick={() => dispatch({ type: 'SET_STEP', payload: 3 })} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300">
          Atgal
        </button>
        <button
          onClick={() => dispatch({ type: 'SET_STEP', payload: 5 })}
          disabled={!state.omnivaGenerated}
          className="bg-blue-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Toliau
        </button>
      </div>
    </div>
  );
};

export default Step4Shipment;
