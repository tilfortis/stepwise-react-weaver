import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useAppContext } from '@/context/AppContext';
import { sendEmail, downloadStickerWithAuth } from '@/services/api';
import { downloadBlob } from '@/utils/helpers';
import Spinner from '@/components/Spinner';
import type { Supplier, SendEmailPayload } from '@/types';

const Step5Email: React.FC = () => {
  const { state, dispatch, customAlert } = useAppContext();
  const [emailTo, setEmailTo] = useState('');
  const [emailCc, setEmailCc] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [attachmentsReady, setAttachmentsReady] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(5);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Build email fields from current state
  useEffect(() => {
    const uniqueEmails =
      state.selectedScenario === 'manual'
        ? ['']
        : [...new Set(state.selectedSamples.map((s) => (s.supplier as Supplier).email).filter(Boolean))];
    setEmailTo(uniqueEmails.join(', '));

    const sampleNumbers = state.selectedSamples.map((s) => s.sampleNumber).join(', ');
    setEmailSubject(`Mėginių paėmimas - ${sampleNumbers}`);

    const dateDisplay = state.pickupDate
      ? new Date(state.pickupDate).toLocaleDateString('lt-LT')
      : new Date().toLocaleDateString('lt-LT');

    const sampleLines = state.selectedSamples.map((s) => {
      const supplier = s.supplier?.name || '';
      const annexNr = s.annex?.nr || '';
      const variety = s.annex?.veisle || s.annex?.variety || '';
      const note = s.note || '';
      let line = `- ${s.sampleNumber}: ${supplier}, Priedas: ${annexNr}`;
      if (variety) line += `, Veislė: ${variety}`;
      if (note) line += ` (${note})`;
      return line;
    }).join('\n');

    setEmailBody(
      `Sveiki,\n\nInformuojame, kad ${dateDisplay} bus paimti šie mėginiai:\n\n${sampleLines}\n\nPagarbiai/Kind regards,\nRenata Bernotienė\nLogistikos administratorė\nUAB "Baltijos javai"\nTel. Nr.: +37069858747\nEmail.: info@baltijosjavai.lt`
    );
  }, [state.selectedSamples, state.selectedScenario, state.pickupDate]);

  // Cooldown timer (run once on mount)
  useEffect(() => {
    const readyAt = Date.now() + 5000;
    cooldownRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));
      setCooldownSeconds(remaining);
      if (remaining <= 0) {
        setAttachmentsReady(true);
        if (cooldownRef.current) clearInterval(cooldownRef.current);
      }
    }, 200);

    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const handleDownloadSampleSticker = async () => {
    if (!attachmentsReady) {
      customAlert(`Failai dar ruošiami. Bandykite po ${cooldownSeconds} s.`);
      return;
    }
    const firstSampleNumber = state.selectedSamples[0]?.sampleNumber;
    if (!firstSampleNumber) return;
    try {
      const blob = await downloadStickerWithAuth(state.authToken, 'sample', firstSampleNumber, state.selectedScenario);
      downloadBlob(blob, 'meginio_lipdukas.pdf');
    } catch {
      customAlert('Nepavyko atsisiųsti failo. Patikrinkite ryšį ir bandykite dar kartą.');
    }
  };

  const handleDownloadPostSticker = async () => {
    if (!attachmentsReady) {
      customAlert(`Failai dar ruošiami. Bandykite po ${cooldownSeconds} s.`);
      return;
    }
    const firstSampleNumber = state.selectedSamples[0]?.sampleNumber;
    if (!firstSampleNumber) return;
    try {
      const blob = await downloadStickerWithAuth(state.authToken, 'post', firstSampleNumber, state.selectedScenario);
      downloadBlob(blob, 'siuntos_lipdukas.pdf');
    } catch {
      customAlert('Nepavyko atsisiųsti failo. Patikrinkite ryšį ir bandykite dar kartą.');
    }
  };

  const handleSend = useCallback(async () => {
    if (!emailTo.trim()) {
      customAlert('Įveskite gavėjo el. pašto adresą.');
      return;
    }

    setIsSending(true);
    try {
      const payload: SendEmailPayload = {
        scenario: state.selectedScenario || 'manual',
        to: emailTo.trim(),
        subject: emailSubject,
        body: emailBody,
        pickupDate: state.pickupDate,
        samples: state.selectedSamples.map((s) => ({
          clientId: (s.supplier as Supplier).Id ?? (s.supplier as Supplier).id ?? null,
          sampleNumber: s.sampleNumber,
          annex: s.annex?.nr || null,
          vadybininkas: (s.annex as unknown as Record<string, unknown>)?.vadybininkas as string || '',
        })),
      };
      if (emailCc.trim()) payload.cc = emailCc.trim();

      await sendEmail(state.authToken, payload);
      dispatch({ type: 'SET_STEP', payload: 6 });
    } catch (err) {
      console.error('Nepavyko išsiųsti el. laiško:', err);
      customAlert('Nepavyko išsiųsti el. laiško. Bandykite dar kartą.');
    } finally {
      setIsSending(false);
    }
  }, [emailTo, emailCc, emailSubject, emailBody, state, dispatch, customAlert]);

  const attachmentCount = state.isManualOnlyLabel ? 1 : 2;

  return (
    <div className="step-card bg-white p-8 rounded-xl shadow-lg">
      <div className="mb-4">
        <span className="text-red-500 font-semibold">Scenarijus:</span>
        <span className="text-gray-700 font-medium ml-2">{state.selectedScenarioText}</span>
      </div>

      <h2 className="text-xl font-semibold text-gray-700 mb-1">5. El. laiško siuntimas</h2>
      <p className="text-gray-500 mb-6">Patikrinkite suformuotą el. laišką ūkiui ir prisegtus dokumentus.</p>

      <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
        <div className="p-4 border-b bg-gray-50 space-y-2">
          <div>
            <label className="text-sm font-medium text-gray-500">Kam:</label>
            <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-500">CC:</label>
            <input type="email" value={emailCc} onChange={(e) => setEmailCc(e.target.value)} placeholder="Papildomi gavėjai, atskirti kableliu" className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-500">Tema:</label>
            <input type="text" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
          </div>
        </div>

        <div className="p-4">
          <label className="text-sm font-medium text-gray-500">Laiško tekstas:</label>
          <textarea rows={10} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
        </div>

        <div className="p-4 border-t bg-gray-50">
          <h4 className="text-sm font-semibold mb-2 text-gray-600">Prisegtukai ({attachmentCount}):</h4>
          {!attachmentsReady && (
            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mb-2">
              Failai ruošiami. Galėsite atsisiųsti po <span className="font-semibold">{cooldownSeconds}</span> s.
            </div>
          )}
          <div className="flex space-x-3">
            <button onClick={handleDownloadSampleSticker} disabled={!attachmentsReady} className="flex items-center bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full hover:bg-blue-200 cursor-pointer disabled:opacity-50">
              <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              meginio_lipdukas.pdf
            </button>
            {!state.isManualOnlyLabel && (
              <button onClick={handleDownloadPostSticker} disabled={!attachmentsReady} className="flex items-center bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full hover:bg-blue-200 cursor-pointer disabled:opacity-50">
                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                siuntos_lipdukas.pdf
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-between">
        <button onClick={() => dispatch({ type: 'SET_STEP', payload: 4 })} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300">
          Atgal
        </button>
        <div className="flex items-center">
          <button onClick={handleSend} disabled={isSending} className="bg-green-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed">
            Siųsti
          </button>
          {isSending && (
            <span className="inline-flex items-center ml-3 text-green-600">
              <Spinner className="text-green-600" />
              <span className="ml-2">Siunčiama...</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default Step5Email;
