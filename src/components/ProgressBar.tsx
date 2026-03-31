import React from 'react';
import { useAppContext } from '@/context/AppContext';

const ProgressBar: React.FC = () => {
  const { state } = useAppContext();
  const totalSteps = 6;
  const progress = ((state.currentStep - 1) / (totalSteps - 1)) * 100;

  return (
    <div className="relative w-full bg-gray-200 rounded-full h-2.5 mb-6">
      <div
        className="bg-blue-600 h-2.5 rounded-full"
        style={{ width: `${progress}%`, transition: 'width 0.3s ease-in-out' }}
      />
    </div>
  );
};

export default ProgressBar;
