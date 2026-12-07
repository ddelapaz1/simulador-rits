import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IEC60617_SYMBOLS, type NormalizedSymbolKind } from '../symbols/iec60617';
import { NormalizedSymbolSvg } from './NormalizedSymbolSvg';

const PHASE1_SYMBOL_KINDS: NormalizedSymbolKind[] = [
  'antenna_uhf',
  'monocanal_uhf',
  'broadband_uhf',
  'programmable_uhf',
  'attenuator_fixed',
  'attenuator_variable',
  'filter_lte',
  'splitter_2way',
  'mixer_matv_sat',
  'load_75ohm',
  'power_supply',
  'distribution_exit',
];

export const SymbolLegend: React.FC = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <div className="symbol-legend-wrapper">
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        data-testid="btn-toggle-legend"
      >
        {t('actions.toggleLegend')} {open ? '▾' : '▸'}
      </button>

      {open && (
        <div
          className="symbol-legend-popover"
          role="region"
          aria-label={t('workspace.legendTitle')}
          data-testid="symbol-legend-panel"
        >
          <div className="symbol-legend-header">
            <strong>{t('workspace.legendTitle')}</strong>
            <button
              type="button"
              className="btn-icon-close"
              onClick={() => setOpen(false)}
              aria-label={t('actions.close')}
            >
              ×
            </button>
          </div>
          <div className="symbol-legend-grid">
            {PHASE1_SYMBOL_KINDS.map((kind) => {
              const sym = IEC60617_SYMBOLS[kind];
              return (
                <div key={kind} className="symbol-legend-item">
                  <div className="symbol-legend-icon">
                    <NormalizedSymbolSvg kind={kind} width={44} height={34} />
                  </div>
                  <div className="symbol-legend-text">
                    <div className="symbol-legend-name">{sym.labelCa}</div>
                    <div className="symbol-legend-desc">{sym.legendDescCa}</div>
                    <div className="symbol-legend-ref">{sym.standardRef}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="symbol-legend-ports">
            <div className="symbol-legend-ports-title">{t('workspace.portLegendTitle')}</div>
            <ul>
              <li>
                <span className="port-dot port-dot-rf" aria-hidden="true" /> {t('workspace.portLegendRf')}
              </li>
              <li>
                <span className="port-dot port-dot-dc" aria-hidden="true" /> {t('workspace.portLegendDc')}
              </li>
              <li>{t('workspace.portLegendCrossing')}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
