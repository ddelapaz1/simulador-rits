import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '../../src/i18n';
import { CATALOG_BY_ID } from '../../src/catalog';
import { CatalogPanel } from '../../src/components/CatalogPanel';
import { DatasheetModal } from '../../src/components/DatasheetModal';

const noop = () => {};

function renderPanel(props: Partial<React.ComponentProps<typeof CatalogPanel>> = {}) {
  return render(
    <CatalogPanel onAddEquipment={noop} onSelectLinkComponent={noop} onOpenDatasheet={noop} {...props} />,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});

describe('Catàleg — filtres, fitxes i comparativa (D18–D23)', () => {
  it('D18: filtra per fabricant, sistema de bastidor i tipus de dada', () => {
    renderPanel();
    fireEvent.change(screen.getByTestId('catalog-filter-manufacturer'), { target: { value: 'Fagor' } });
    expect(screen.getByTestId('catalog-card-fagor-sps-523')).toBeInTheDocument();
    expect(screen.queryByTestId('catalog-card-alcad-zg-421')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('catalog-filter-clear'));
    fireEvent.change(screen.getByTestId('catalog-filter-system'), { target: { value: 'ALCAD_ZG' } });
    expect(screen.getByTestId('catalog-card-alcad-zg-421')).toBeInTheDocument();
    expect(screen.queryByTestId('catalog-card-fagor-sps-523')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('catalog-filter-clear'));
    fireEvent.change(screen.getByTestId('catalog-filter-kind'), { target: { value: 'didactic' } });
    expect(screen.getByTestId('catalog-card-did-att-03')).toBeInTheDocument();
    expect(screen.queryByTestId('catalog-card-televes-543603')).not.toBeInTheDocument();
  });

  it('D19: les targetes mostren dades clau i la referència amb nom comercial', () => {
    renderPanel();
    fireEvent.change(screen.getByTestId('catalog-search'), { target: { value: 'AS-125' } });
    const card = screen.getByTestId('catalog-card-alcad-as-125');
    expect(card).toHaveTextContent('AS-125 (9050083)');
    expect(within(card).getByTestId('catalog-keyspecs-alcad-as-125').children.length).toBeGreaterThan(0);
  });

  it('D20: ressalta els ponts compatibles amb el mòdul seleccionat', () => {
    renderPanel({ selectedModel: CATALOG_BY_ID['alcad-zg-421'] });
    expect(screen.getByTestId('catalog-compat-hint')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('catalog-search'), { target: { value: 'PZ-010' } });
    expect(screen.getByTestId('catalog-card-alcad-pz-010')).toHaveAttribute('data-compat', 'compatible');
  });

  it('mostra les càrregues de qualsevol marca que encaixen al sistema filtrat', () => {
    renderPanel({ selectedModel: CATALOG_BY_ID['ikusi-szb-550'] });
    const system = screen.getByTestId('catalog-filter-system');
    fireEvent.change(system, { target: { value: 'SZB' } });
    for (const load of ['televes-4061', 'alcad-rc-110', 'fagor-cx-75f']) {
      expect(screen.getByTestId(`catalog-card-${load}`)).toHaveAttribute('data-compat', 'compatible');
    }
    expect(screen.queryByTestId('catalog-card-did-load-iec')).not.toBeInTheDocument();
    fireEvent.change(system, { target: { value: 'ALCAD_ZG' } });
    expect(screen.getByTestId('catalog-card-did-load-iec')).toHaveAttribute('data-compat', 'incompatible');
    expect(screen.queryByTestId('catalog-card-alcad-rc-110')).not.toBeInTheDocument();
  });

  it('D22: preferits persistents i grup «usats en aquest projecte»', () => {
    const { unmount } = renderPanel({ usedModelIds: ['fagor-sps-523'] });
    expect(screen.getByTestId('catalog-group-used')).toBeInTheDocument();
    // «Usats al projecte» comença plegat perquè no empenyi el catàleg cap avall
    expect(screen.queryByTestId('catalog-card-used-fagor-sps-523')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('catalog-group-toggle-used'));
    expect(screen.getByTestId('catalog-card-used-fagor-sps-523')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('catalog-group-toggle-used'));
    expect(screen.queryByTestId('catalog-card-used-fagor-sps-523')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('btn-fav-ikusi-szb-550'));
    expect(screen.getByTestId('catalog-card-fav-ikusi-szb-550')).toBeInTheDocument();
    unmount();
    renderPanel();
    expect(screen.getByTestId('catalog-card-fav-ikusi-szb-550')).toBeInTheDocument();
  });

  it('D21: compara fins a 3 models costat per costat', () => {
    renderPanel();
    fireEvent.click(screen.getByTestId('chk-compare-ikusi-szb-550'));
    fireEvent.click(screen.getByTestId('chk-compare-alcad-zg-421'));
    fireEvent.click(screen.getByTestId('chk-compare-fagor-sps-523'));
    expect(screen.getByTestId('chk-compare-ikusi-2250')).toBeDisabled();
    fireEvent.click(screen.getByTestId('btn-open-compare'));
    const modal = screen.getByTestId('compare-modal');
    expect(modal).toHaveTextContent('SZB+550');
    expect(modal.querySelectorAll('.compare-row-diff').length).toBeGreaterThan(0);
  });

  it('D23: la procedència es pot obrir clicant el valor a la fitxa', () => {
    render(<DatasheetModal model={CATALOG_BY_ID['alcad-zg-421']} onClose={noop} />);
    fireEvent.click(screen.getByTestId('spec-source-nominalGainDb'));
    const detail = screen.getByTestId('spec-source-detail');
    expect(detail).toHaveTextContent('Alcad 905 · ZG-421');
    expect(detail).toHaveTextContent('Code 9050039');
  });
});
