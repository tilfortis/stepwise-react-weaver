import React from 'react';
import { useAppContext, useConfirmCallback } from '@/context/AppContext';

const CustomModal: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const confirmRef = useConfirmCallback();

  if (!state.modal.type || (state.modal.type !== 'alert' && state.modal.type !== 'confirm')) return null;

  const handleClose = () => {
    if (state.modal.type === 'confirm' && confirmRef?.current) {
      confirmRef.current(false);
      confirmRef.current = null;
    }
    dispatch({ type: 'HIDE_MODAL' });
  };

  const handleConfirm = () => {
    if (confirmRef?.current) {
      confirmRef.current(true);
      confirmRef.current = null;
    }
    dispatch({ type: 'HIDE_MODAL' });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-[70] flex items-center justify-center">
      <div className="relative mx-auto p-5 border w-full max-w-sm shadow-lg rounded-xl bg-white">
        <div className="mt-3 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
            <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg leading-6 font-medium text-gray-900">{state.modal.title || 'Pranešimas'}</h3>
          <div className="mt-2 px-7 py-3">
            <p className="text-sm text-gray-500" dangerouslySetInnerHTML={{ __html: state.modal.message || '' }} />
          </div>
          <div className="items-center px-4 py-3">
            <div className="flex justify-center space-x-4">
              {state.modal.type === 'confirm' ? (
                <>
                  <button onClick={handleClose} className="px-4 py-2 bg-gray-200 text-gray-800 text-base font-medium rounded-lg w-24 shadow-sm hover:bg-gray-300">
                    Atšaukti
                  </button>
                  <button onClick={handleConfirm} className="px-4 py-2 bg-green-600 text-white text-base font-medium rounded-lg w-24 shadow-sm hover:bg-green-700">
                    Gerai
                  </button>
                </>
              ) : (
                <button onClick={handleClose} className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700">
                  Gerai
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomModal;
