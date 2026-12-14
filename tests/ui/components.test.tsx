import { describe, expect, it, beforeEach, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '../../src/i18n';
import App from '../../src/App';
import { buildPractica01ReferenceProject } from '../../src/scenarios';
import { AUTOSAVE_STORAGE_KEY } from '../../src/state/projectStorage';

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class MockDOMMatrix {
  m41 = 0;
  m42 = 0;
  a = 1;
  b = 0;
  c = 0;
  d = 1;
  e = 0;
  f = 0;
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
  vi.stubGlobal('ResizeObserver', MockResizeObserver);
  vi.stubGlobal('DOMMatrix', MockDOMMatrix);
  vi.stubGlobal('DOMMatrixReadOnly', MockDOMMatrix);
});

describe('Simulador RITS UI integration', () => {
  it('renders Catalan classroom interface, persistent reminder, live seed, and 6 steps', () => {
    render(<App />);

    expect(screen.getByTestId('export-reminder-banner')).toHaveTextContent(
      'Recorda lliurar el PDF i el fitxer JSON',
    );
    expect(screen.getByTestId('step-tab-1')).toHaveTextContent('1. Enunciat');
    expect(screen.getByTestId('step-tab-6')).toHaveTextContent('6. Lliurar');
    expect(screen.getByTestId('total-outlets-value')).toHaveTextContent('24 preses');

    const seedBefore = screen.getByTestId('effective-seed-display').textContent;
    fireEvent.change(screen.getByTestId('input-student-name'), {
      target: { value: 'Núria Soler' },
    });
    const seedAfter = screen.getByTestId('effective-seed-display').textContent;
    expect(seedAfter).not.toBe(seedBefore);
  });

  it('displays recovery banner on reload when an autosaved project exists', () => {
    const saved = buildPractica01ReferenceProject('Joan Pons', '2n STI');
    localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(saved));

    render(<App />);

    expect(screen.getByTestId('recovery-banner')).toHaveTextContent(
      'Sessió recuperada automàticament del navegador. Recorda exportar el JSON i el PDF.',
    );

    fireEvent.click(screen.getByTestId('btn-dismiss-recovery'));
    expect(screen.queryByTestId('recovery-banner')).not.toBeInTheDocument();
  });

  it('rejects invalid JSON import without overwriting the open project', async () => {
    render(<App />);

    // Load reference montage so open project has 9 nodes
    fireEvent.click(screen.getByTestId('btn-load-reference'));
    expect(screen.getByTestId('step-2-page')).toBeInTheDocument();
    expect(screen.getByTestId('pick-node-ant-1')).toBeInTheDocument();

    // Attempt invalid JSON import via header file input
    const badFile = new File(
      [
        JSON.stringify({
          schemaVersion: '1.0.0',
          scenarioId: 'practica-01',
          nodes: [{ id: 'x1', modelId: 'model-inexistent', position: { x: 0, y: 0 }, settings: {} }],
          links: [],
        }),
      ],
      'invalid.json',
      { type: 'application/json' },
    );

    // Ensure File.text() exists in jsdom
    Object.defineProperty(badFile, 'text', {
      value: async () =>
        JSON.stringify({
          schemaVersion: '1.0.0',
          scenarioId: 'practica-01',
          nodes: [{ id: 'x1', modelId: 'model-inexistent', position: { x: 0, y: 0 }, settings: {} }],
          links: [],
        }),
    });

    const input = screen.getByTestId('input-import-json');
    fireEvent.change(input, { target: { files: [badFile] } });

    const errorBanner = await screen.findByTestId('import-error-banner');
    expect(errorBanner).toHaveTextContent('model-inexistent');

    // Open project remains intact
    expect(screen.getByTestId('pick-node-ant-1')).toBeInTheDocument();
  });

  it('supports adding equipment, datasheet modal, keyboard wiring checks, meter compare A/B, 3-layer verification, and delivery', () => {
    render(<App />);

    // Step 2: add antenna; a T12 module or PSU cannot be added before the rack
    fireEvent.click(screen.getByTestId('step-tab-2'));
    fireEvent.click(screen.getByTestId('btn-add-model-televes-149221'));
    fireEvent.click(screen.getByTestId('btn-add-model-televes-509812'));
    expect(screen.getByTestId('mount-error-banner')).toHaveTextContent('5239');
    expect(screen.queryByTestId('pick-node-mono-1')).not.toBeInTheDocument();

    // Rack first, then the T12 PSU is mounted on it
    fireEvent.click(screen.getByTestId('btn-add-model-televes-5239'));
    fireEvent.click(screen.getByTestId('btn-add-model-televes-549812'));
    expect(screen.queryByTestId('mount-error-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('pick-node-psu-1')).toBeInTheDocument();

    // Open datasheet modal
    fireEvent.click(screen.getByTestId('btn-datasheet-televes-509812'));
    const modal = screen.getByTestId('datasheet-modal');
    expect(modal).toHaveTextContent('Televés');
    fireEvent.click(screen.getByTestId('btn-close-datasheet'));
    expect(screen.queryByTestId('datasheet-modal')).not.toBeInTheDocument();

    // Step 3: attempt invalid RF/DC cross link via WiringAssistant
    fireEvent.click(screen.getByTestId('step-tab-3'));
    fireEvent.change(screen.getByTestId('wiring-source-node'), { target: { value: 'ant-1' } });
    fireEvent.change(screen.getByTestId('wiring-target-node'), { target: { value: 'psu-1' } });

    expect(screen.getByTestId('wiring-compat-status')).toHaveTextContent('incompatible');

    // Load full reference montage from Step 1 to verify Steps 4, 5, 6 end-to-end
    fireEvent.click(screen.getByTestId('step-tab-1'));
    fireEvent.click(screen.getByTestId('btn-load-reference'));

    // Step 4: Meter & Compare A/B & trace & record
    fireEvent.click(screen.getByTestId('step-tab-4'));
    expect(screen.getByTestId('spectrum-didactic-label')).toHaveTextContent(
      'Espectre simulat — Estimació didàctica',
    );
    fireEvent.click(screen.getByTestId('toggle-compare-ab'));
    expect(screen.getByTestId('meter-point-b')).toBeInTheDocument();

    const firstTraceBtn = screen.getAllByText('Veure traça')[0];
    fireEvent.click(firstTraceBtn);
    fireEvent.click(screen.getByTestId('btn-record-measurement'));
    expect(screen.getByTestId('measurement-recorded-banner')).toBeInTheDocument();

    // Step 5: 3-layer verification + budget + unevaluated notice
    fireEvent.click(screen.getByTestId('step-tab-5'));
    expect(screen.getByTestId('verification-layer-scenario_objective')).toBeInTheDocument();
    expect(screen.getByTestId('verification-layer-equipment_operation')).toBeInTheDocument();
    expect(screen.getByTestId('verification-layer-ict_regulation')).toBeInTheDocument();
    expect(screen.getByTestId('budget-section')).toHaveTextContent('[D]');
    fireEvent.click(screen.getByTestId('btn-run-verification'));
    expect(screen.getByTestId('verification-recorded-banner')).toBeInTheDocument();

    // Step 6: Delivery observations, fingerprint, action log
    fireEvent.click(screen.getByTestId('step-tab-6'));
    expect(screen.getByTestId('delivery-fingerprint').textContent).toMatch(/^[0-9a-f]{64}$/);
    const logTable = screen.getByTestId('action-log-table');
    expect(within(logTable).getByText('Mesura registrada')).toBeInTheDocument();
    expect(within(logTable).getByText('Verificació executada')).toBeInTheDocument();
    expect(screen.getByTestId('btn-download-pdf')).toBeEnabled();
  });

  it('supports keyboard tab navigation, catalog search, legend toggle, inspector nudge, and undo/redo buttons', () => {
    render(<App />);

    // Keyboard tab navigation
    const tab1 = screen.getByTestId('step-tab-1');
    tab1.focus();
    fireEvent.keyDown(tab1, { key: 'ArrowRight' });
    expect(screen.getByTestId('step-2-page')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId('step-tab-2'), { key: 'End' });
    expect(screen.getByTestId('step-6-page')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId('step-tab-6'), { key: 'Home' });
    expect(screen.getByTestId('step-1-page')).toBeInTheDocument();

    // Load reference and open Step 2
    fireEvent.click(screen.getByTestId('btn-load-reference'));
    expect(screen.getByTestId('step-2-page')).toBeInTheDocument();

    // Search catalog
    const search = screen.getByTestId('catalog-search');
    fireEvent.change(search, { target: { value: '509812' } });
    expect(screen.getByTestId('catalog-card-televes-509812')).toBeInTheDocument();
    expect(screen.queryByTestId('catalog-card-televes-149221')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });

    // Toggle symbol legend
    fireEvent.click(screen.getByTestId('btn-toggle-legend'));
    expect(screen.getByTestId('symbol-legend-panel')).toBeInTheDocument();

    // Mounted modules only slide along the rail: mono-1 is blocked by mono-2, the PSU can move right
    fireEvent.click(screen.getByTestId('pick-node-mono-1'));
    expect(screen.getByTestId('inspector-rack-slot')).toHaveTextContent('posició 1 de 16');
    expect(screen.queryByTestId('nudge-up')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('nudge-right'));
    expect(screen.getByTestId('inspector-rack-slot')).toHaveTextContent('posició 1 de 16');

    fireEvent.click(screen.getByTestId('btn-inspector-deselect'));
    fireEvent.click(screen.getByTestId('pick-node-psu-1'));
    expect(screen.getByTestId('inspector-rack-slot')).toHaveTextContent('posició 5 de 16');
    fireEvent.click(screen.getByTestId('nudge-right'));
    expect(screen.getByTestId('inspector-rack-slot')).toHaveTextContent('posició 6 de 16');

    // Undo restores slot 5, redo moves it again to slot 6
    fireEvent.click(screen.getByTestId('btn-undo'));
    expect(screen.getByTestId('inspector-rack-slot')).toHaveTextContent('posició 5 de 16');
    fireEvent.click(screen.getByTestId('btn-redo'));
    expect(screen.getByTestId('inspector-rack-slot')).toHaveTextContent('posició 6 de 16');

    // Free-standing equipment still moves in X/Y
    fireEvent.click(screen.getByTestId('btn-inspector-deselect'));
    fireEvent.click(screen.getByTestId('pick-node-ant-1'));
    expect(screen.getByText(/X: 40 · Y: -330/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('nudge-right'));
    expect(screen.getByText(/X: 60 · Y: -330/)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('btn-inspector-deselect'));
    fireEvent.click(screen.getByTestId('pick-node-mono-1'));
    // Delete node removes it and its links, then Undo restores it
    fireEvent.click(screen.getByTestId('btn-delete-node'));
    expect(screen.queryByTestId('pick-node-mono-1')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('btn-undo'));
    expect(screen.getByTestId('pick-node-mono-1')).toBeInTheDocument();
  });

  it('reverts slider gain changes on Undo and shows union of channels in MeterPanel Compare A/B', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('btn-load-reference'));

    // Slider drag + release + Undo
    fireEvent.click(screen.getByTestId('pick-node-mono-1'));
    const slider = screen.getByTestId('inspector-gain-slider') as HTMLInputElement;
    const initialGain = slider.value;
    fireEvent.mouseDown(slider);
    fireEvent.change(slider, { target: { value: '36' } });
    fireEvent.mouseUp(slider);
    expect((screen.getByTestId('inspector-gain-input') as HTMLInputElement).value).toBe('36');

    fireEvent.click(screen.getByTestId('btn-undo'));
    expect((screen.getByTestId('inspector-gain-input') as HTMLInputElement).value).toBe(initialGain);

    // MeterPanel Compare A/B: Point A has 1 channel (mono-1:rf_out_b) and Point B has 4 channels (ant-1:rf_out)
    fireEvent.click(screen.getByTestId('step-tab-4'));
    fireEvent.change(screen.getByTestId('meter-point-a'), { target: { value: 'mono-1:rf_out_b' } });
    fireEvent.click(screen.getByTestId('toggle-compare-ab'));
    fireEvent.change(screen.getByTestId('meter-point-b'), { target: { value: 'ant-1:rf_out' } });

    const table = screen.getByTestId('meter-mux-table');
    expect(within(table).getByTestId('meter-row-RGE1')).toBeInTheDocument();
    expect(within(table).getByTestId('meter-row-MPE2')).toBeInTheDocument();
    expect(within(table).getByTestId('meter-row-MAUT')).toBeInTheDocument();
    expect(within(table).getByTestId('meter-row-MPE5')).toBeInTheDocument();
  });

  it('shows auto-created digital filters and per-filter gain in Inspector for programmable headends in CAG mode', () => {
    render(<App />);

    // Step 2: add antenna + programmable headend (Avant 12)
    fireEvent.click(screen.getByTestId('step-tab-2'));
    fireEvent.click(screen.getByTestId('btn-add-model-televes-149221'));
    fireEvent.change(screen.getByTestId('catalog-search'), { target: { value: '532201' } });
    fireEvent.click(screen.getByTestId('btn-add-model-televes-532201'));

    // Before wiring, programmable headend in auto CAG mode shows empty filters hint
    fireEvent.click(screen.getByTestId('pick-node-prog-1'));
    expect(screen.getByTestId('inspector-programmable-filters')).toBeInTheDocument();
    expect(screen.getByTestId('inspector-programmable-filters-count')).toHaveTextContent('0 / 32');
    expect(screen.getByTestId('inspector-programmable-filters-empty')).toBeInTheDocument();

    // Wire ant-1:rf_out -> prog-1:rf_in_uhf1 via WiringAssistant (Step 3)
    fireEvent.click(screen.getByTestId('step-tab-3'));
    fireEvent.change(screen.getByTestId('wiring-source-node'), { target: { value: 'ant-1' } });
    fireEvent.change(screen.getByTestId('wiring-source-port'), { target: { value: 'rf_out' } });
    fireEvent.change(screen.getByTestId('wiring-target-node'), { target: { value: 'prog-1' } });
    fireEvent.change(screen.getByTestId('wiring-target-port'), { target: { value: 'rf_in_uhf1' } });
    fireEvent.click(screen.getByTestId('btn-create-link'));

    // Return to Step 2 and inspect prog-1: 4 filters created automatically with per-filter gain
    fireEvent.click(screen.getByTestId('step-tab-2'));
    expect(screen.getByTestId('inspector-programmable-filters-count')).toHaveTextContent('4 / 32');
    const filterTable = screen.getByTestId('inspector-programmable-filters-table');
    const rowC22 = within(filterTable).getByTestId('prog-filter-row-C22');
    expect(rowC22).toHaveTextContent('F1');
    expect(rowC22).toHaveTextContent('C22');
    expect(rowC22).toHaveTextContent('100.0');
    expect(within(filterTable).getByTestId('prog-filter-row-C28')).toHaveTextContent('F2');
    expect(within(filterTable).getByTestId('prog-filter-row-C35')).toHaveTextContent('F3');
    expect(within(filterTable).getByTestId('prog-filter-row-C44')).toHaveTextContent('F4');

    // Adjusting target output updates the output and gain for every filter
    const targetInput = screen.getByTestId('inspector-target-output-input');
    fireEvent.change(targetInput, { target: { value: '105' } });
    expect(within(screen.getByTestId('inspector-programmable-filters-table')).getByTestId('prog-filter-row-C22')).toHaveTextContent('105.0');

    // Switching to manual mode hides the auto CAG filters panel and shows manual gain control
    fireEvent.click(screen.getByTestId('btn-prog-mode-manual'));
    expect(screen.queryByTestId('inspector-programmable-filters')).not.toBeInTheDocument();
    expect(screen.getByTestId('inspector-gain-input')).toBeInTheDocument();

    // Switching back to automatic CAG mode restores the filters table
    fireEvent.click(screen.getByTestId('btn-prog-mode-auto'));
    expect(screen.getByTestId('inspector-programmable-filters-table')).toBeInTheDocument();
  });

  it('supports varying UHF channels (4–6), output target (80–105 dBµV), FM/DAB/SAT, random regeneration, and statement code recovery', () => {
    render(<App />);

    // Starts with default statement code P1-4U96-S0-BASE and 4 mux rows
    expect(screen.getByTestId('statement-code-display')).toHaveTextContent('P1-4U96-S0-BASE');
    expect(within(screen.getByTestId('mux-table')).getAllByRole('row')).toHaveLength(5); // header + 4 rows

    // Change UHF count to 6, target output to 104 dBµV, enable FM + DAB + 2 satellite dishes
    fireEvent.click(screen.getByTestId('btn-uhf-count-6'));
    fireEvent.change(screen.getByTestId('input-target-output'), { target: { value: '104' } });
    fireEvent.click(screen.getByTestId('toggle-service-fm'));
    fireEvent.click(screen.getByTestId('toggle-service-dab'));
    fireEvent.click(screen.getByTestId('btn-sat-dishes-2'));

    expect(screen.getByTestId('statement-code-display')).toHaveTextContent('P1-6U104-FDS2-BASE');
    expect(screen.getByTestId('header-statement-code')).toHaveTextContent('P1-6U104-FDS2-BASE');
    expect(within(screen.getByTestId('mux-table')).getAllByRole('row')).toHaveLength(7); // header + 6 rows
    expect(screen.getByTestId('statement-body-text')).toHaveTextContent('104,0 dBµV');
    expect(screen.getByTestId('statement-body-text')).toHaveTextContent('FM');
    expect(screen.getByTestId('statement-body-text')).toHaveTextContent('DAB');
    expect(screen.getByTestId('statement-body-text')).toHaveTextContent('2 antenes parabòliques');

    // Load reference example for this custom statement and verify Step 5 passes 100%
    fireEvent.click(screen.getByTestId('btn-load-reference'));
    fireEvent.click(screen.getByTestId('step-tab-5'));
    expect(screen.getByTestId('count-no-compleix')).toHaveTextContent('No compleix: 0');
    expect(screen.getByTestId('rule-row-objective_service_fm')).toHaveTextContent('Compleix');
    expect(screen.getByTestId('rule-row-objective_service_dab')).toHaveTextContent('Compleix');
    expect(screen.getByTestId('rule-row-objective_service_sat')).toHaveTextContent('Compleix');

    // Return to Step 1 and regenerate random statement
    fireEvent.click(screen.getByTestId('step-tab-1'));
    const beforeRandom = screen.getByTestId('statement-code-display').textContent;
    fireEvent.click(screen.getByTestId('btn-regenerate-statement'));
    const afterRandom = screen.getByTestId('statement-code-display').textContent ?? '';
    expect(afterRandom).not.toBe(beforeRandom);
    expect(afterRandom).toMatch(/^P1-[456]U\d{2,3}-F?D?S[012]-[2-9A-HJ-NP-Z]{4}$/);

    // Invalid code shows error and keeps current statement intact
    fireEvent.change(screen.getByTestId('input-statement-code'), { target: { value: 'BAD-CODE' } });
    fireEvent.click(screen.getByTestId('btn-load-statement-code'));
    expect(screen.getByTestId('statement-code-error')).toBeInTheDocument();
    expect(screen.getByTestId('statement-code-display')).toHaveTextContent(afterRandom);

    // Valid code recovers exact statement (case-insensitive)
    fireEvent.change(screen.getByTestId('input-statement-code'), {
      target: { value: 'p1-5u84-fs1-4k7m' },
    });
    fireEvent.click(screen.getByTestId('btn-load-statement-code'));
    expect(screen.queryByTestId('statement-code-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('statement-code-display')).toHaveTextContent('P1-5U84-FS1-4K7M');
    expect(within(screen.getByTestId('mux-table')).getAllByRole('row')).toHaveLength(6); // header + 5 rows
    expect(screen.getByTestId('statement-body-text')).toHaveTextContent('84,0 dBµV');

    // Reset back to default statement
    fireEvent.click(screen.getByTestId('btn-reset-default-statement'));
    expect(screen.getByTestId('statement-code-display')).toHaveTextContent('P1-4U96-S0-BASE');
  });
});
