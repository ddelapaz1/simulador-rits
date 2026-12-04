import React, { useEffect, useState } from 'react';
import { DeliveryPanel } from './components/DeliveryPanel';
import { HeaderBar, type StepNumber } from './components/HeaderBar';
import { MeterPanel } from './components/MeterPanel';
import { PracticeSelectorStep } from './components/PracticeSelectorStep';
import { VerificationPanel } from './components/VerificationPanel';
import { Workspace2D } from './components/Workspace2D';
import { ProjectStoreProvider, useProjectStore } from './state/useProjectStore';

const HASH_BY_STEP: Record<StepNumber, string> = {
  1: '#/enunciat',
  2: '#/muntar',
  3: '#/cablejar',
  4: '#/mesurar',
  5: '#/verificar',
  6: '#/lliurar',
};

function parseStepFromHash(hash: string): StepNumber {
  const normalized = hash.toLowerCase();
  if (normalized.includes('muntar')) return 2;
  if (normalized.includes('cablejar')) return 3;
  if (normalized.includes('mesurar')) return 4;
  if (normalized.includes('verificar')) return 5;
  if (normalized.includes('lliurar')) return 6;
  return 1;
}

const AppContent: React.FC = () => {
  const [activeStep, setActiveStep] = useState<StepNumber>(() =>
    typeof window !== 'undefined' ? parseStepFromHash(window.location.hash) : 1,
  );
  const { undo, redo } = useProjectStore();

  const handleSelectStep = (step: StepNumber) => {
    setActiveStep(step);
    if (typeof window !== 'undefined') {
      window.location.hash = HASH_BY_STEP[step];
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      setActiveStep(parseStepFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global keyboard Undo/Redo shortcuts when not typing in inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTextField) return;

      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return (
    <div className="app-shell">
      <HeaderBar activeStep={activeStep} onSelectStep={handleSelectStep} />

      <main className="app-main">
        {activeStep === 1 && <PracticeSelectorStep onGoToStep={handleSelectStep} />}
        {(activeStep === 2 || activeStep === 3) && (
          <Workspace2D
            mode={activeStep === 2 ? 'build' : 'wire'}
            onRequestWireMode={() => handleSelectStep(3)}
          />
        )}
        {activeStep === 4 && <MeterPanel />}
        {activeStep === 5 && <VerificationPanel />}
        {activeStep === 6 && <DeliveryPanel />}
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ProjectStoreProvider>
      <AppContent />
    </ProjectStoreProvider>
  );
};

export default App;
