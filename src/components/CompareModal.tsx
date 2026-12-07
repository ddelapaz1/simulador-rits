import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { formatReference } from '../catalog';
import type { CatalogEquipmentModel } from '../contracts';
import { buildSpecRows, isDidacticSpecField } from './catalogSpecs';

export interface CompareModalProps {
  models: CatalogEquipmentModel[];
  onClose: () => void;
  onRemove: (modelId: string) => void;
}

/**
 * Comparador de 2–3 models del catàleg (D21): una columna per model i una fila per
 * paràmetre. Les files on els valors difereixen es destaquen per ajudar a justificar
 * l'elecció a la memòria de la pràctica.
 */
export const CompareModal: React.FC<CompareModalProps> = ({ models, onClose, onRemove }) => {
  const { t } = useTranslation();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const rowsByModel = models.map((m) => new Map(buildSpecRows(m).map((r) => [r.field, r])));
  const fieldOrder: { field: string; label: string }[] = [];
  const seen = new Set<string>();
  for (const rows of rowsByModel) {
    for (const row of rows.values()) {
      if (row.field === 'reference' || seen.has(row.field)) continue;
      seen.add(row.field);
      fieldOrder.push({ field: row.field, label: row.label.replace(' [D]', '') });
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card modal-card-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        data-testid="compare-modal"
      >
        <div className="modal-header">
          <div>
            <h2 id="compare-modal-title" className="modal-title">
              {t('compare.title')}
            </h2>
            <div className="modal-subtitle">{t('compare.subtitle')}</div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            data-testid="btn-close-compare"
          >
            {t('actions.close')}
          </button>
        </div>
        <div className="modal-body">
          <div className="table-scroll">
            <table className="data-table compact-table compare-table">
              <thead>
                <tr>
                  <th scope="col">{t('compare.parameter')}</th>
                  {models.map((m) => (
                    <th key={m.id} scope="col">
                      <div className="compare-model-name">{m.nameCa}</div>
                      <div className="caption-muted">
                        {m.manufacturer} · {formatReference(m)}
                      </div>
                      <span className={`badge ${m.isDidactic ? 'badge-didactic' : 'badge-commercial'}`}>
                        {m.isDidactic ? t('catalog.badgeDidactic') : t('catalog.badgeCommercial')}
                      </span>{' '}
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => onRemove(m.id)}
                        data-testid={`btn-compare-remove-${m.id}`}
                      >
                        {t('compare.remove')}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {fieldOrder.map(({ field, label }) => {
                  const values = rowsByModel.map((rows) => rows.get(field)?.value ?? '—');
                  const differs = new Set(values).size > 1;
                  return (
                    <tr key={field} className={differs ? 'compare-row-diff' : undefined}>
                      <th scope="row">{label}</th>
                      {values.map((value, idx) => (
                        <td key={models[idx].id}>
                          {value}
                          {value !== '—' && isDidacticSpecField(models[idx], field) && (
                            <span className="badge badge-didactic spec-didactic-badge">[D]</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="caption-muted">{t('compare.legend')}</p>
        </div>
      </div>
    </div>
  );
};
