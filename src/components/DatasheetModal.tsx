import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { CatalogEquipmentModel } from '../contracts';
import { EquipmentIllustration } from './EquipmentIllustration';

export interface DatasheetModalProps {
  model: CatalogEquipmentModel | null;
  onClose: () => void;
}

export const DatasheetModal: React.FC<DatasheetModalProps> = ({ model, onClose }) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!model) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [model, onClose]);

  if (!model) return null;

  const rf = model.rfSpecs;
  const pwr = model.powerSpecs;

  const specsRows: { label: string; value: string }[] = [
    { label: 'Referència', value: `${model.manufacturer} · ${model.reference}` },
    {
      label: 'Banda de freqüència',
      value: `${rf.freqRangeMhz[0]}–${rf.freqRangeMhz[1]} MHz`,
    },
  ];
  if (rf.gainDbi !== undefined) specsRows.push({ label: 'Guany antena', value: `${rf.gainDbi} dBi` });
  if (rf.frontToBackRatioDb !== undefined)
    specsRows.push({ label: 'Relació davant/darrere', value: `${rf.frontToBackRatioDb} dB` });
  if (rf.channelsSupported)
    specsRows.push({
      label: 'Canals suportats',
      value: `C${rf.channelsSupported[0]}–C${rf.channelsSupported[1]}`,
    });
  if (rf.nominalGainDb !== undefined)
    specsRows.push({ label: 'Guany nominal', value: `${rf.nominalGainDb} dB` });
  if (rf.gainRegulationRangeDb)
    specsRows.push({
      label: 'Regulació de guany',
      value: `${rf.gainRegulationRangeDb[0]}–${rf.gainRegulationRangeDb[1]} dB (pas ${rf.gainStepDb ?? 0.5} dB)`,
    });
  if (rf.inputLoopLossDb !== undefined)
    specsRows.push({ label: 'Pèrdua pas entrada Z', value: `${rf.inputLoopLossDb} dB` });
  if (rf.outputThroughLossDb !== undefined)
    specsRows.push({ label: 'Pèrdua pas sortida Z', value: `${rf.outputThroughLossDb} dB` });
  if (rf.maxInputDbuv !== undefined)
    specsRows.push({ label: 'Nivell màx. entrada', value: `${rf.maxInputDbuv} dBµV` });
  if (rf.maxOutputDbuv !== undefined)
    specsRows.push({
      label: 'Nivell màx. sortida',
      value: `${rf.maxOutputDbuv} dBµV (${rf.maxOutputMethod ?? '—'})`,
    });
  if (rf.noiseFigureDb !== undefined)
    specsRows.push({ label: 'Figura de soroll', value: `${rf.noiseFigureDb} dB` });
  if (rf.adjacentRejectionDb !== undefined)
    specsRows.push({ label: 'Rebuig canal adjacent', value: `${rf.adjacentRejectionDb} dB` });
  if (rf.fixedAttenuationDb !== undefined)
    specsRows.push({ label: 'Atenuació fixa', value: `${rf.fixedAttenuationDb} dB` });
  if (rf.variableAttenuationRangeDb)
    specsRows.push({
      label: 'Atenuació regulable',
      value: `${rf.variableAttenuationRangeDb[0]}–${rf.variableAttenuationRangeDb[1]} dB`,
    });
  if (rf.insertionLossDb !== undefined)
    specsRows.push({ label: "Pèrdua d'inserció", value: `${rf.insertionLossDb} dB` });
  if (rf.splitterTapLossDb !== undefined)
    specsRows.push({ label: 'Pèrdua de repartiment', value: `${rf.splitterTapLossDb} dB` });
  if (rf.bridgeInsertionLossDb !== undefined)
    specsRows.push({ label: 'Pèrdua per pont Z', value: `${rf.bridgeInsertionLossDb} dB` });
  if (pwr?.supplyVoltageVdc !== undefined)
    specsRows.push({ label: 'Tensió alimentació', value: `+${pwr.supplyVoltageVdc} Vcc` });
  if (pwr?.currentConsumptionMa !== undefined)
    specsRows.push({ label: 'Consum', value: `${pwr.currentConsumptionMa} mA` });
  if (pwr?.maxOutputCurrentMa !== undefined)
    specsRows.push({ label: 'Corrent màx. sortida', value: `${pwr.maxOutputCurrentMa} mA` });
  if (model.price)
    specsRows.push({
      label: 'Preu orientatiu [D]',
      value: `${model.price.amountEur.toFixed(2)} € (${model.price.source})`,
    });

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="datasheet-modal-title"
        data-testid="datasheet-modal"
      >
        <div className="modal-header">
          <div>
            <h2 id="datasheet-modal-title" className="modal-title">
              {model.nameCa}
            </h2>
            <div className="modal-subtitle">
              {model.manufacturer} · {model.reference}{' '}
              <span className={`badge ${model.isDidactic ? 'badge-didactic' : 'badge-commercial'}`}>
                {model.isDidactic ? t('catalog.badgeDidactic') : t('catalog.badgeCommercial')}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            data-testid="btn-close-datasheet"
          >
            {t('actions.close')}
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-desc">{model.descriptionCa}</p>

          <div className="datasheet-top-grid">
            <div className="datasheet-illustration-box">
              <EquipmentIllustration model={model} />
              <div className="caption-muted">{t('inspector.illustrationCaption')}</div>
            </div>

            <div>
              <h3>{t('datasheet.specsTitle')}</h3>
              <table className="data-table compact-table">
                <tbody>
                  {specsRows.map((row) => (
                    <tr key={row.label}>
                      <th>{row.label}</th>
                      <td>{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {model.unknownFields.length > 0 && (
            <div className="alert alert-warning" role="note">
              <strong>{t('datasheet.unknownFieldsTitle')}</strong>
              <ul className="unknown-fields-list">
                {model.unknownFields.map((uf) => (
                  <li key={uf.field}>
                    <code>{uf.field}</code> ={' '}
                    <strong>
                      {uf.didacticFallbackValue} {uf.unit}
                    </strong>{' '}
                    — {uf.reasonCa}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h3>{t('datasheet.provenanceTitle')}</h3>
          {model.provenance.length === 0 ? (
            <p className="caption-muted">Model didàctic intern del simulador.</p>
          ) : (
            <div className="table-scroll">
              <table className="data-table compact-table">
                <thead>
                  <tr>
                    <th>{t('datasheet.colField')}</th>
                    <th>{t('datasheet.colValue')}</th>
                    <th>{t('datasheet.colDoc')}</th>
                    <th>{t('datasheet.colLocation')}</th>
                    <th>{t('datasheet.colSource')}</th>
                  </tr>
                </thead>
                <tbody>
                  {model.provenance.map((prov, idx) => (
                    <tr key={`${prov.field}-${idx}`}>
                      <td>
                        <code>{prov.field}</code>
                      </td>
                      <td>
                        {prov.value} {prov.unit}
                      </td>
                      <td>
                        {prov.documentCode} ({prov.revision})
                      </td>
                      <td>{prov.location}</td>
                      <td>
                        {prov.url ? (
                          <a href={prov.url} target="_blank" rel="noopener noreferrer">
                            PDF / web ↗
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {model.datasheetUrl && (
            <div className="modal-footer-links">
              <a
                href={model.datasheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                {t('datasheet.externalLink')} ↗
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
