import React, { Fragment, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatReference, isPriceStale } from '../catalog';
import type { CatalogEquipmentModel } from '../contracts';
import { buildSpecRows, isDidacticSpecField, provenanceForField } from './catalogSpecs';
import { EquipmentIllustration } from './EquipmentIllustration';

export interface DatasheetModalProps {
  model: CatalogEquipmentModel | null;
  onClose: () => void;
}

export const DatasheetModal: React.FC<DatasheetModalProps> = ({ model, onClose }) => {
  const { t } = useTranslation();
  const [openField, setOpenField] = useState<string | null>(null);

  useEffect(() => {
    setOpenField(null);
  }, [model]);

  useEffect(() => {
    if (!model) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [model, onClose]);

  if (!model) return null;

  const specsRows = buildSpecRows(model);
  const priceStale = model.price ? isPriceStale(model.price.date) : false;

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
              {model.manufacturer} · {formatReference(model)}{' '}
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
              <p className="caption-muted">{t('datasheet.provenanceHint')}</p>
              <table className="data-table compact-table datasheet-specs-table">
                <tbody>
                  {specsRows.map((row) => {
                    const sources = provenanceForField(model, row.field);
                    const didactic = isDidacticSpecField(model, row.field);
                    const isOpen = openField === row.field;
                    return (
                      <Fragment key={row.field}>
                        <tr>
                          <th>{row.label}</th>
                          <td>
                            {sources.length > 0 ? (
                              <button
                                type="button"
                                className="spec-source-btn"
                                aria-expanded={isOpen}
                                aria-controls={`spec-source-${row.field}`}
                                onClick={() => setOpenField(isOpen ? null : row.field)}
                                data-testid={`spec-source-${row.field}`}
                                title={t('datasheet.showSource')}
                              >
                                {row.value} <span className="spec-source-icon" aria-hidden="true">ⓘ</span>
                              </button>
                            ) : (
                              row.value
                            )}
                            {didactic && (
                              <span className="badge badge-didactic spec-didactic-badge" title={t('datasheet.didacticValue')}>
                                [D]
                              </span>
                            )}
                            {row.field === 'price' && priceStale && (
                              <span className="badge badge-warn spec-didactic-badge" data-testid="price-stale-badge">
                                {t('datasheet.priceStale')}
                              </span>
                            )}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="spec-source-row" id={`spec-source-${row.field}`}>
                            <td colSpan={2}>
                              {sources.map((src, idx) => (
                                <div key={`${src.field}-${idx}`} className="spec-source-detail" data-testid="spec-source-detail">
                                  <div>
                                    <strong>{src.documentCode}</strong> · {t('datasheet.revision')} {src.revision}
                                  </div>
                                  <div>
                                    {t('datasheet.location')}: {src.location}
                                  </div>
                                  <div>
                                    {t('datasheet.literalValue')}: {src.value} {src.unit}
                                    {src.notes ? ` — ${src.notes}` : ''}
                                  </div>
                                  <div className="caption-muted">
                                    {t('datasheet.consultedAt')} {src.consultedAt}
                                    {src.url && (
                                      <>
                                        {' · '}
                                        <a href={src.url} target="_blank" rel="noopener noreferrer">
                                          {t('datasheet.openDocument')} ↗
                                        </a>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
              {model.price && (
                <p className="caption-muted" data-testid="price-source">
                  {t('datasheet.priceSource')}: {model.price.source}
                </p>
              )}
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
