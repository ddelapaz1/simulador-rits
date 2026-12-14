import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EvaluatedRule, EvaluationLayer, RuleStatus } from '../contracts';
import { formatReference } from '../catalog/classify';
import { useProjectStore } from '../state/useProjectStore';

const LAYER_ORDER: EvaluationLayer[] = [
  'scenario_objective',
  'equipment_operation',
  'ict_regulation',
];

function statusClassName(status: RuleStatus): string {
  switch (status) {
    case 'compleix':
      return 'badge-ok';
    case 'no_compleix':
      return 'badge-error';
    case 'no_avaluable':
      return 'badge-warn';
    case 'no_aplica':
      return 'badge-neutral';
  }
}

interface BudgetItemRow {
  key: string;
  name: string;
  reference: string;
  qtyLabel: string;
  unitPriceEur: number | null;
  subtotalEur: number | null;
  isDidactic: boolean;
  source: string;
}

export const VerificationPanel: React.FC = () => {
  const { t } = useTranslation();
  const { state, catalogMap, runVerification } = useProjectStore();
  const { project, scenario, verification, ictProfile } = state;
  const [verifiedFlash, setVerifiedFlash] = useState(false);

  const groupedRules = useMemo(() => {
    const groups: Record<EvaluationLayer, EvaluatedRule[]> = {
      scenario_objective: [],
      equipment_operation: [],
      ict_regulation: [],
    };
    for (const rule of verification.rules) {
      groups[rule.layer].push(rule);
    }
    return groups;
  }, [verification.rules]);

  const budget = useMemo(() => {
    const rows: BudgetItemRow[] = [];
    let totalEur = 0;

    const nodeCounts = new Map<string, number>();
    for (const node of project.nodes) {
      nodeCounts.set(node.modelId, (nodeCounts.get(node.modelId) ?? 0) + 1);
    }

    for (const [modelId, qty] of nodeCounts.entries()) {
      const model = catalogMap[modelId];
      if (!model) continue;
      if (!model.price) {
        if (model.family === 'distribution_exit') continue;
        rows.push({
          key: `node-${modelId}`,
          name: model.nameCa,
          reference: `${model.manufacturer} ${formatReference(model)}`,
          qtyLabel: `${qty} u.`,
          unitPriceEur: null,
          subtotalEur: null,
          isDidactic: model.isDidactic,
          source: 'Sense preu declarat',
        });
        continue;
      }
      const subtotal = qty * model.price.amountEur;
      totalEur += subtotal;
      rows.push({
        key: `node-${modelId}`,
        name: model.nameCa,
        reference: `${model.manufacturer} ${formatReference(model)}`,
        qtyLabel: `${qty} u.`,
        unitPriceEur: model.price.amountEur,
        subtotalEur: subtotal,
        isDidactic: model.price.isDidactic,
        source: model.price.source,
      });
    }

    const linkUnitCounts = new Map<string, number>();
    const linkMeters = new Map<string, number>();

    for (const link of project.links) {
      if (!link.catalogModelId) continue;
      const model = catalogMap[link.catalogModelId];
      if (model?.subtype === 'coax_rg6' || link.linkType === 'coax_rg6') {
        linkMeters.set(
          link.catalogModelId,
          (linkMeters.get(link.catalogModelId) ?? 0) + (link.lengthMeters ?? 0),
        );
      } else {
        linkUnitCounts.set(link.catalogModelId, (linkUnitCounts.get(link.catalogModelId) ?? 0) + 1);
      }
    }

    for (const [modelId, qty] of linkUnitCounts.entries()) {
      const model = catalogMap[modelId];
      if (!model?.price) continue;
      const subtotal = qty * model.price.amountEur;
      totalEur += subtotal;
      rows.push({
        key: `link-${modelId}`,
        name: model.nameCa,
        reference: `${model.manufacturer} ${formatReference(model)}`,
        qtyLabel: `${qty} u.`,
        unitPriceEur: model.price.amountEur,
        subtotalEur: subtotal,
        isDidactic: model.price.isDidactic,
        source: model.price.source,
      });
    }

    for (const [modelId, meters] of linkMeters.entries()) {
      const model = catalogMap[modelId];
      if (!model?.price) continue;
      const isRoll = /100\s*m|bobina|rotllo/i.test(`${model.nameCa} ${model.price.source}`);
      const rolls = Math.max(1, Math.ceil(meters / 100));
      const billableQty = isRoll ? rolls : meters;
      const qtyLabel = isRoll
        ? `${rolls} ${rolls === 1 ? 'rotllo' : 'rotllos'} (${meters.toFixed(1)} m)`
        : `${meters.toFixed(1)} m`;
      const subtotal = billableQty * model.price.amountEur;
      totalEur += subtotal;
      rows.push({
        key: `coax-${modelId}`,
        name: model.nameCa,
        reference: `${model.manufacturer} ${formatReference(model)}`,
        qtyLabel,
        unitPriceEur: model.price.amountEur,
        subtotalEur: subtotal,
        isDidactic: model.price.isDidactic,
        source: model.price.source,
      });
    }

    return { rows, totalEur };
  }, [project.nodes, project.links, catalogMap]);

  const handleRunVerification = () => {
    runVerification();
    setVerifiedFlash(true);
    setTimeout(() => setVerifiedFlash(false), 2500);
  };

  return (
    <section className="step-page" aria-labelledby="verification-title" data-testid="step-5-page">
      {/* Summary Card */}
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h1 id="verification-title" className="page-title">
              {t('verification.title')}
            </h1>
            <div className="subtitle-row">
              <span className="badge badge-commercial">{verification.profileId}</span>
              <span className="caption-muted">
                {verification.profileVersion} · {t('step1.effectiveSeedLabel')}:{' '}
                <code>{project.effectiveSeed}</code>
                {scenario.statementCode && (
                  <>
                    {' '}· {t('step1.statementCodeLabel')}: <code>{scenario.statementCode}</code>
                  </>
                )}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleRunVerification}
            data-testid="btn-run-verification"
          >
            {t('actions.runVerification')}
          </button>
        </div>

        {verifiedFlash && (
          <div className="banner banner-success" role="status" data-testid="verification-recorded-banner">
            {t('verification.verificationRecorded')}
          </div>
        )}

        <div className="verification-summary-row">
          <div
            className={`global-status-pill ${
              verification.hasIncompleteMontage
                ? 'global-warn'
                : verification.globalApplicablePass
                  ? 'global-pass'
                  : 'global-fail'
            }`}
            data-testid="verification-global-status"
          >
            {verification.hasIncompleteMontage
              ? t('verification.incompleteMontageNotice')
              : verification.globalApplicablePass
                ? t('verification.globalPass')
                : t('verification.globalFail')}
          </div>

          <div className="counts-pills">
            <span className="badge badge-ok" data-testid="count-compleix">
              {t('verification.statuses.compleix')}: {verification.counts.compleix}
            </span>
            <span className="badge badge-error" data-testid="count-no-compleix">
              {t('verification.statuses.no_compleix')}: {verification.counts.no_compleix}
            </span>
            <span className="badge badge-warn" data-testid="count-no-avaluable">
              {t('verification.statuses.no_avaluable')}: {verification.counts.no_avaluable}
            </span>
            <span className="badge badge-neutral" data-testid="count-no-aplica">
              {t('verification.statuses.no_aplica')}: {verification.counts.no_aplica}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Layers */}
      {LAYER_ORDER.map((layer) => {
        const rules = groupedRules[layer];
        return (
          <div
            key={layer}
            className="panel-card"
            data-testid={`verification-layer-${layer}`}
          >
            <h2 className="card-title">{t(`verification.layers.${layer}`)}</h2>
            {rules.length === 0 ? (
              <p className="caption-muted">—</p>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('verification.colRule')}</th>
                      <th>{t('verification.colStatus')}</th>
                      <th>{t('verification.colMeasured')}</th>
                      <th>{t('verification.colLimit')}</th>
                      <th>{t('verification.colPoint')}</th>
                      <th>{t('verification.colCause')}</th>
                      <th>{t('verification.colSource')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rules.map((rule) => (
                      <tr key={rule.id} data-testid={`rule-row-${rule.id}`}>
                        <td>
                          <strong>{rule.titleCa}</strong>
                          {rule.isDidacticEstimate && (
                            <span className="badge badge-didactic"> [Estimació didàctica]</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${statusClassName(rule.status)}`}>
                            {t(`verification.statuses.${rule.status}`)}
                          </span>
                        </td>
                        <td className="num-cell">
                          {rule.roundedValue !== null
                            ? `${rule.roundedValue.toFixed(1)} ${rule.unit}`
                            : '—'}
                        </td>
                        <td className="num-cell">{rule.limitDisplay}</td>
                        <td>{rule.evaluationPointCa}</td>
                        <td>{rule.causeCa ?? '—'}</td>
                        <td className="caption-muted">{rule.sourceCitation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      {/* Unevaluated quality params notice */}
      <div className="panel-card">
        <h2 className="card-title">{t('verification.unevaluatedTitle')}</h2>
        <p className="caption-muted">{t('verification.unevaluatedNotice')}</p>
        {ictProfile.unevaluatedInPhase1.length > 0 && (
          <div className="table-scroll">
            <table className="data-table compact-table">
              <thead>
                <tr>
                  <th>Paràmetre</th>
                  <th>Límit reglamentari</th>
                  <th>Font</th>
                  <th>Motiu Fase 1</th>
                </tr>
              </thead>
              <tbody>
                {ictProfile.unevaluatedInPhase1.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.parameterCa}</strong>
                    </td>
                    <td className="num-cell">{item.limitDisplay}</td>
                    <td>{item.source}</td>
                    <td>{item.reasonCa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Material Budget [D] */}
      <div className="panel-card" data-testid="budget-section">
        <div className="panel-card-header">
          <div>
            <h2 className="card-title">{t('verification.budgetTitle')}</h2>
            <p className="caption-muted">{t('verification.budgetSubtitle')}</p>
          </div>
          <div className="budget-total-pill" data-testid="budget-total">
            {t('verification.budgetTotal')}:{' '}
            <strong>{budget.totalEur.toFixed(2).replace('.', ',')} € [D]</strong>
          </div>
        </div>

        {budget.rows.length === 0 ? (
          <p className="caption-muted">Cap equip muntat al RITS per pressupostar.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table compact-table">
              <thead>
                <tr>
                  <th>{t('verification.budgetColItem')}</th>
                  <th>{t('verification.budgetColRef')}</th>
                  <th>{t('verification.budgetColQty')}</th>
                  <th>{t('verification.budgetColUnitPrice')}</th>
                  <th>{t('verification.budgetColSubtotal')}</th>
                </tr>
              </thead>
              <tbody>
                {budget.rows.map((row) => (
                  <tr key={row.key}>
                    <td>
                      {row.name}{' '}
                      {row.isDidactic && <span className="badge badge-didactic">[D]</span>}
                    </td>
                    <td>{row.reference}</td>
                    <td className="num-cell">{row.qtyLabel}</td>
                    <td className="num-cell">
                      {row.unitPriceEur !== null
                        ? `${row.unitPriceEur.toFixed(2).replace('.', ',')} €`
                        : '—'}
                    </td>
                    <td className="num-cell">
                      {row.subtotalEur !== null
                        ? `${row.subtotalEur.toFixed(2).replace('.', ',')} €`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
