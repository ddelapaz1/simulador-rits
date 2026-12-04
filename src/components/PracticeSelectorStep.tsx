import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { channelCenterFreqMhz } from '../contracts';
import { M0237_CURRICULUM } from '../curriculum/m0237';
import { resolveScenarioMuxes } from '../domain';
import { useProjectStore } from '../state/useProjectStore';

export interface PracticeSelectorStepProps {
  onGoToStep: (step: 2 | 3) => void;
}

export const PracticeSelectorStep: React.FC<PracticeSelectorStepProps> = ({ onGoToStep }) => {
  const { t } = useTranslation();
  const { state, updateStudent, loadReferenceExample, resetProject } = useProjectStore();
  const { project, scenario, ictProfile } = state;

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

  return (
    <section className="step-page" aria-labelledby="step1-title" data-testid="step-1-page">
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

          <p className="statement-body">{scenario.statementCa}</p>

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
