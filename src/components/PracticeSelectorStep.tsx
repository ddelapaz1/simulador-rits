import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Link2, RotateCcw, Shuffle } from 'lucide-react';
import { channelCenterFreqMhz } from '../contracts';
import { M0237_CURRICULUM } from '../curriculum/m0237';
import {
  DEFAULT_STATEMENT_CODE,
  getStatementConfigFromCode,
  MAX_TARGET_OUTPUT_DBUV,
  MIN_TARGET_OUTPUT_DBUV,
  resolveScenarioMuxes,
} from '../domain';
import { useProjectStore } from '../state/useProjectStore';

export interface PracticeSelectorStepProps {
  onGoToStep: (step: 2 | 3) => void;
}

const UHF_COUNTS: ReadonlyArray<4 | 5 | 6> = [4, 5, 6];
const SAT_OPTIONS: ReadonlyArray<0 | 1 | 2> = [0, 1, 2];

export const PracticeSelectorStep: React.FC<PracticeSelectorStepProps> = ({ onGoToStep }) => {
  const { t } = useTranslation();
  const {
    state,
    updateStudent,
    updateStatementConfig,
    applyStatementCode,
    regenerateRandomStatement,
    resetDefaultStatement,
    loadReferenceExample,
    resetProject,
  } = useProjectStore();
  const { project, scenario, ictProfile } = state;

  const statementCode = scenario.statementCode ?? DEFAULT_STATEMENT_CODE;
  const statementConfig = useMemo(
    () => getStatementConfigFromCode(project.statementCode),
    [project.statementCode],
  );
  const isDefaultStatement = statementCode === DEFAULT_STATEMENT_CODE;

  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeLoadedMsg, setCodeLoadedMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const resolvedMuxes = useMemo(
    () => resolveScenarioMuxes(scenario, project.effectiveSeed),
    [scenario, project.effectiveSeed],
  );

  const relevantRaGroups = useMemo(() => {
    const idSet = new Set(scenario.curriculumCriteriaIds);
    return M0237_CURRICULUM.map((ra) => ({
      ...ra,
      criteria: ra.criteria.filter((c) => idSet.has(c.id)),
    })).filter((ra) => ra.criteria.length > 0);
  }, [scenario.curriculumCriteriaIds]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(statementCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  const handleCopyShareLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('enunciat', statementCode);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  const handleLoadCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    setCodeLoadedMsg(null);
    const res = applyStatementCode(codeInput);
    if (!res.ok) {
      setCodeError(res.errorMessage ?? 'Codi invàlid.');
      return;
    }
    setCodeInput('');
    setCodeLoadedMsg(t('step1.loadCodeSuccess', { code: res.code }));
    setTimeout(() => setCodeLoadedMsg(null), 3000);
  };

  const handleRegenerate = () => {
    setCodeError(null);
    setCodeLoadedMsg(null);
    regenerateRandomStatement();
  };

  const handleTargetChange = (rawVal: string) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    updateStatementConfig({
      targetHeadendOutputDbuv: Math.min(
        MAX_TARGET_OUTPUT_DBUV,
        Math.max(MIN_TARGET_OUTPUT_DBUV, Math.round(parsed)),
      ),
    });
  };

  return (
    <section className="step-page" aria-labelledby="step1-title" data-testid="step-1-page">
      {/* Statement Configurator & Shareable Code Card */}
      <div className="panel-card statement-config-card" data-testid="statement-config-card">
        <div className="panel-card-header">
          <div>
            <h2 className="card-title">{t('step1.statementConfigTitle')}</h2>
            <p className="caption-muted">{t('step1.statementConfigHelp')}</p>
          </div>
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleRegenerate}
              data-testid="btn-regenerate-statement"
            >
              <Shuffle size={14} aria-hidden="true" />
              {t('actions.regenerateRandom')}
            </button>
            {!isDefaultStatement && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setCodeError(null);
                  setCodeLoadedMsg(null);
                  resetDefaultStatement();
                }}
                data-testid="btn-reset-default-statement"
              >
                <RotateCcw size={14} aria-hidden="true" />
                {t('actions.resetDefaultStatement')}
              </button>
            )}
          </div>
        </div>

        {/* Shareable code bar + load code form */}
        <div className="statement-code-bar">
          <div className="statement-code-active">
            <span className="seed-card-label">{t('step1.statementCodeLabel')}:</span>
            <code className="statement-code-value" data-testid="statement-code-display">
              {statementCode}
            </code>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={handleCopyCode}
              data-testid="btn-copy-statement-code"
            >
              {copiedCode ? (
                <>
                  <Check size={12} aria-hidden="true" /> {t('actions.codeCopied')}
                </>
              ) : (
                <>
                  <Copy size={12} aria-hidden="true" /> {t('actions.copyCode')}
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={handleCopyShareLink}
              data-testid="btn-copy-statement-link"
            >
              {copiedLink ? (
                <>
                  <Check size={12} aria-hidden="true" /> {t('actions.linkCopied')}
                </>
              ) : (
                <>
                  <Link2 size={12} aria-hidden="true" /> {t('actions.copyShareLink')}
                </>
              )}
            </button>
          </div>

          <form className="statement-code-loader" onSubmit={handleLoadCodeSubmit}>
            <label htmlFor="statement-code-input" className="visually-hidden">
              {t('step1.loadCodeLabel')}
            </label>
            <input
              id="statement-code-input"
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                if (codeError) setCodeError(null);
              }}
              placeholder={t('step1.loadCodePlaceholder')}
              className="statement-code-input"
              data-testid="input-statement-code"
            />
            <button
              type="submit"
              className="btn btn-secondary btn-sm"
              disabled={codeInput.trim().length === 0}
              data-testid="btn-load-statement-code"
            >
              {t('actions.loadStatementCode')}
            </button>
          </form>
        </div>

        {codeError && (
          <div className="alert alert-error" role="alert" data-testid="statement-code-error">
            {codeError}
          </div>
        )}
        {codeLoadedMsg && (
          <div className="banner banner-success banner-compact" role="status" data-testid="statement-code-loaded">
            {codeLoadedMsg}
          </div>
        )}

        {/* Parameter Controls */}
        <div className="statement-params-grid">
          {/* UHF Channel Count (4–6) */}
          <div className="statement-param-group">
            <span className="statement-param-label">{t('step1.uhfCountLabel')}</span>
            <div className="segmented-group" role="group" aria-label={t('step1.uhfCountLabel')}>
              {UHF_COUNTS.map((count) => {
                const active = statementConfig.uhfChannelCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={active}
                    className={`segmented-btn ${active ? 'segmented-btn-active' : ''}`}
                    onClick={() => updateStatementConfig({ uhfChannelCount: count })}
                    data-testid={`btn-uhf-count-${count}`}
                  >
                    {count} {t('step1.uhfChannelsUnit')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Headend Output Level (80–105 dBµV) */}
          <div className="statement-param-group">
            <label htmlFor="target-output-input" className="statement-param-label">
              {t('step1.targetOutputLabel')}
            </label>
            <div className="target-output-control">
              <input
                type="range"
                min={MIN_TARGET_OUTPUT_DBUV}
                max={MAX_TARGET_OUTPUT_DBUV}
                step={1}
                value={statementConfig.targetHeadendOutputDbuv}
                onChange={(e) => handleTargetChange(e.target.value)}
                aria-label={t('step1.targetOutputLabel')}
                className="target-output-slider"
                data-testid="slider-target-output"
              />
              <div className="target-output-num-wrap">
                <input
                  id="target-output-input"
                  type="number"
                  min={MIN_TARGET_OUTPUT_DBUV}
                  max={MAX_TARGET_OUTPUT_DBUV}
                  step={1}
                  value={statementConfig.targetHeadendOutputDbuv}
                  onChange={(e) => handleTargetChange(e.target.value)}
                  className="target-output-input"
                  data-testid="input-target-output"
                />
                <span className="target-output-unit">dBµV</span>
              </div>
            </div>
          </div>

          {/* Additional Services: FM & DAB */}
          <div className="statement-param-group">
            <span className="statement-param-label">{t('step1.extraServicesLabel')}</span>
            <div className="service-toggles-row">
              <label className={`service-toggle-chip ${statementConfig.requireFm ? 'service-toggle-chip-active' : ''}`}>
                <input
                  type="checkbox"
                  checked={statementConfig.requireFm}
                  onChange={(e) => updateStatementConfig({ requireFm: e.target.checked })}
                  data-testid="toggle-service-fm"
                />
                <span>{t('step1.serviceFmLabel')}</span>
              </label>

              <label className={`service-toggle-chip ${statementConfig.requireDab ? 'service-toggle-chip-active' : ''}`}>
                <input
                  type="checkbox"
                  checked={statementConfig.requireDab}
                  onChange={(e) => updateStatementConfig({ requireDab: e.target.checked })}
                  data-testid="toggle-service-dab"
                />
                <span>{t('step1.serviceDabLabel')}</span>
              </label>
            </div>
          </div>

          {/* Satellite Dishes (0, 1, 2) */}
          <div className="statement-param-group">
            <span className="statement-param-label">{t('step1.satDishesLabel')}</span>
            <div className="segmented-group" role="group" aria-label={t('step1.satDishesLabel')}>
              {SAT_OPTIONS.map((dishes) => {
                const active = statementConfig.satDishes === dishes;
                const label =
                  dishes === 0
                    ? t('step1.satDishesNone')
                    : dishes === 1
                      ? t('step1.satDishesOne')
                      : t('step1.satDishesTwo');
                return (
                  <button
                    key={dishes}
                    type="button"
                    aria-pressed={active}
                    className={`segmented-btn ${active ? 'segmented-btn-active' : ''}`}
                    onClick={() => updateStatementConfig({ satDishes: dishes })}
                    data-testid={`btn-sat-dishes-${dishes}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="step1-grid">
        {/* Left / Top Identity + Statement */}
        <div className="panel-card">
          <div className="panel-card-header">
            <div>
              <h1 id="step1-title" className="page-title">
                {scenario.titleCa}
              </h1>
              <div className="subtitle-row">
                <span className="badge badge-commercial">{ictProfile.nameCa}</span>
                <span className="caption-muted">
                  {t('step1.statementDateLabel')}: {project.statementDate}
                </span>
              </div>
            </div>
            <div className="inline-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onGoToStep(2)}
                data-testid="btn-start-build"
              >
                {t('actions.goToBuild')} →
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  loadReferenceExample();
                  onGoToStep(2);
                }}
                data-testid="btn-load-reference"
              >
                {t('actions.loadReference')}
              </button>
              {project.nodes.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost-danger"
                  onClick={resetProject}
                  data-testid="btn-reset-project"
                >
                  {t('actions.resetClean')}
                </button>
              )}
            </div>
          </div>

          <div className="statement-summary-pills" data-testid="statement-summary-pills">
            <span className="pill-neutral">
              {t('step1.summaryUhfBadge', { count: resolvedMuxes.length })}
            </span>
            <span className="pill-neutral">
              {t('step1.summaryTargetBadge', {
                target: statementConfig.targetHeadendOutputDbuv.toFixed(1).replace('.', ','),
              })}
            </span>
            {scenario.requiredServices?.fm && (
              <span className="pill-ok">{t('step1.summaryFmBadge')}</span>
            )}
            {scenario.requiredServices?.dab && (
              <span className="pill-ok">{t('step1.summaryDabBadge')}</span>
            )}
            {scenario.requiredServices?.satDishes === 1 && (
              <span className="pill-warn">{t('step1.summarySatOneBadge')}</span>
            )}
            {scenario.requiredServices?.satDishes === 2 && (
              <span className="pill-warn">{t('step1.summarySatTwoBadge')}</span>
            )}
          </div>

          <p className="statement-body" data-testid="statement-body-text">
            {scenario.statementCa}
          </p>

          <div className="objectives-box">
            <h2>{t('step1.objectivesTitle')}</h2>
            <ul>
              {scenario.objectivesCa.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Student identification card */}
        <div className="panel-card">
          <h2 className="card-title">{t('step1.studentSectionTitle')}</h2>
          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="student-name-input">{t('step1.studentNameLabel')}</label>
              <input
                id="student-name-input"
                type="text"
                value={project.student.nameOrId}
                onChange={(e) => updateStudent({ nameOrId: e.target.value })}
                placeholder={t('step1.studentNamePlaceholder')}
                data-testid="input-student-name"
              />
            </div>

            <div className="form-field">
              <label htmlFor="student-group-input">{t('step1.studentGroupLabel')}</label>
              <input
                id="student-group-input"
                type="text"
                value={project.student.group}
                onChange={(e) => updateStudent({ group: e.target.value })}
                placeholder={t('step1.studentGroupPlaceholder')}
                data-testid="input-student-group"
              />
            </div>
          </div>

          <div className="seed-card" aria-live="polite">
            <div className="seed-card-row">
              <span className="seed-card-label">{t('step1.effectiveSeedLabel')}:</span>
              <code className="seed-value" data-testid="effective-seed-display">
                {project.effectiveSeed}
              </code>
            </div>
            <p className="caption-muted">{t('step1.effectiveSeedHelp')}</p>
          </div>

          <div className="distribution-summary">
            <h3>{t('step1.distributionTitle')}</h3>
            <div className="kpi-pair">
              <div className="kpi-box">
                <span className="kpi-label">{t('step1.totalOutletsLabel')}</span>
                <strong className="kpi-value" data-testid="total-outlets-value">
                  {scenario.totalOutletsServed} {t('step1.outletsUnit')}
                </strong>
              </div>
              <div className="kpi-box">
                <span className="kpi-label">{t('step1.refAntennaLabel')}</span>
                <strong className="kpi-value">{scenario.referenceAntennaGainDbi} dBi</strong>
              </div>
            </div>

            {scenario.outletLossProfiles && scenario.outletLossProfiles.length > 0 && (
              <div className="table-scroll">
                <table className="data-table compact-table">
                  <thead>
                    <tr>
                      <th>{t('step1.lossProfileColOutlet')}</th>
                      <th>{t('step1.lossProfileColLow')}</th>
                      <th>{t('step1.lossProfileColHigh')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenario.outletLossProfiles.map((profile) => (
                      <tr key={profile.outletId}>
                        <td>{profile.labelCa}</td>
                        <td className="num-cell">{profile.lossAt470MhzDb.toFixed(1)} dB</td>
                        <td className="num-cell">{profile.lossAt694MhzDb.toFixed(1)} dB</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Multiplexes Table */}
      <div className="panel-card">
        <h2 className="card-title">{t('step1.muxTableTitle')}</h2>
        <div className="table-scroll">
          <table className="data-table" data-testid="mux-table">
            <thead>
              <tr>
                <th>{t('step1.muxColMux')}</th>
                <th>{t('step1.muxColChannel')}</th>
                <th>{t('step1.muxColFreq')}</th>
                <th>{t('step1.muxColNature')}</th>
                <th>{t('step1.muxColRefLevel')}</th>
                <th>{t('step1.muxColTarget')}</th>
                <th>{t('step1.muxColTolerance')}</th>
                <th>{t('step1.muxColMandatory')}</th>
              </tr>
            </thead>
            <tbody>
              {resolvedMuxes.map((mux) => (
                <tr key={mux.muxId}>
                  <td>
                    <strong>{mux.label}</strong> <span className="caption-muted">({mux.muxId})</span>
                  </td>
                  <td className="num-cell">C{mux.channel}</td>
                  <td className="num-cell">{channelCenterFreqMhz(mux.channel)} MHz</td>
                  <td>{mux.nature}</td>
                  <td className="num-cell">
                    {mux.baseLevelDbuv !== undefined ? `${mux.baseLevelDbuv.toFixed(1)} dBµV` : '—'}
                  </td>
                  <td className="num-cell">
                    <strong>{mux.targetHeadendOutputDbuv.toFixed(1)} dBµV</strong>
                  </td>
                  <td className="num-cell">±{mux.toleranceDb.toFixed(1)} dB</td>
                  <td>{mux.mandatory ? t('step1.yes') : t('step1.no')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expandable Curriculum Criteria */}
      <div className="panel-card">
        <details className="curriculum-details" data-testid="curriculum-details">
          <summary className="curriculum-summary">
            <span>{t('step1.curriculumTitle')}</span>
            <span className="caption-muted">{t('step1.curriculumExpandHint')}</span>
          </summary>
          <div className="curriculum-groups">
            {relevantRaGroups.map((ra) => (
              <div key={ra.id} className="curriculum-ra-group">
                <h3>
                  {ra.id}: <span className="ra-title-desc">{ra.titleCa}</span>
                </h3>
                <ul>
                  {ra.criteria.map((c) => (
                    <li key={c.id}>
                      <strong>{c.id}</strong> — {c.textCa}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
};
