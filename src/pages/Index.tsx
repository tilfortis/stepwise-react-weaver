import React from 'react';
import { AppProvider, useAppContext } from '@/context/AppContext';
import Header from '@/components/Header';
import ProgressBar from '@/components/ProgressBar';
import RegisterView from '@/components/RegisterView';
import CustomModal from '@/components/modals/CustomModal';
import UniversalEmailModal from '@/components/modals/UniversalEmailModal';
import CourierModal from '@/components/modals/CourierModal';
import AuthTokenModal from '@/components/modals/AuthTokenModal';
import Step1ScenarioSelection from '@/components/steps/Step1ScenarioSelection';
import Step2DataEntry from '@/components/steps/Step2DataEntry';
import Step2Manual from '@/components/steps/Step2Manual';
import Step3Stickers from '@/components/steps/Step3Stickers';
import Step4Shipment from '@/components/steps/Step4Shipment';
import Step5Email from '@/components/steps/Step5Email';
import Step6Success from '@/components/steps/Step6Success';

const WizardContent: React.FC = () => {
  const { state } = useAppContext();

  const renderMain = () => {
    if (state.view === 'register') {
      return <RegisterView />;
    }

    const renderStep = () => {
      switch (state.currentStep) {
        case 1: return <Step1ScenarioSelection />;
        case 2: return state.selectedScenario === 'manual' ? <Step2Manual /> : <Step2DataEntry />;
        case 3: return <Step3Stickers />;
        case 4: return <Step4Shipment />;
        case 5: return <Step5Email />;
        case 6: return <Step6Success />;
        default: return <Step1ScenarioSelection />;
      }
    };

    return (
      <div className="min-h-screen bg-gray-100 py-8 px-4">
        <div className="max-w-5xl mx-auto">
          <Header />
          <ProgressBar />
          {renderStep()}
        </div>
      </div>
    );
  };

  return (
    <>
      {renderMain()}
      <AuthTokenModal />
      <CustomModal />
      <UniversalEmailModal />
      <CourierModal />
    </>
  );
};

const Index: React.FC = () => {
  return (
    <AppProvider>
      <WizardContent />
    </AppProvider>
  );
};

export default Index;
