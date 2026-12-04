import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/useProjectStore';
import { SpectrumSvg } from './SpectrumSvg';

export const MeterPanel: React.FC = () => {
  const { t } = useTranslation();
  const { state, recordMeasurement } = useProjectStore();
  const { simulation } = state;

  const pointsList = useMemo(
    () => Object.values(simulation.measurementPoints),
    [simulation.measurementPoints],
  );

  const defaultPointId = useMemo(() => {
    if (
      simulation.headendOutputPointId &&
      simulation.measurementPoints[simulation.headendOutputPointId]
    ) {
      return simulation.headendOutputPointId;
    }
    return pointsList[0]?.pointId ?? '';
  }, [simulation.headendOutputPointId, simulation.measurementPoints, pointsList]);

  const [pointAId, setPointAId] = useState(defaultPointId);
  const [compareMode, setCompareMode] = useState(false);
  const [pointBId, setPointBId] = useState('');
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [recordedFlash, setRecordedFlash] = useState(false);

  // Sync valid Point A when montage changes
  useEffect(() => {
    if (!pointAId || !simulation.measurementPoints[pointAId]) {
      setPointAId(defaultPointId);
    }
  }, [pointAId, simulation.measurementPoints, defaultPointId]);

  // Pick sensible default Point B (e.g., antenna out or second point)
  useEffect(() => {
    if (compareMode && (!pointBId || !simulation.measurementPoints[pointBId])) {
      const candidate =
        pointsList.find((p) => p.kind === 'antenna_out' && p.pointId !== pointAId) ??
        pointsList.find((p) => p.pointId !== pointAId) ??
        pointsList[0];
      setPointBId(candidate?.pointId ?? '');
    }
  }, [compareMode, pointBId, pointAId, pointsList, simulation.measurementPoints]);

  const pointA = simulation.measurementPoints[pointAId] ?? pointsList[0] ?? null;
  const pointB = compareMode && pointBId ? (simulation.measurementPoints[pointBId] ?? null) : null;

  const toggleTrace = (muxId: string) => {
    setExpandedTraces((prev) => ({ ...prev, [muxId]: !prev[muxId] }));
  };

  const handleRecordMeasurement = () => {
    if (!pointA) return;
    recordMeasurement(
      pointA.pointId,
      pointA.labelCa,
      pointB?.pointId,
      pointB?.labelCa,
    );
    setRecordedFlash(true);
    setTimeout(() => setRecordedFlash(false), 2500);
  };

  if (!pointA) {
    return (
      <section className="step-page" aria-labelledby="meter-title" data-testid="step-4-page">
        <div className="panel-card">
          <h1 id="meter-title" className="page-title">
            {t('meter.title')}
          </h1>
          <p className="empty-hint">{t('meter.noPointsAvailable')}</p>
        </div>
      </section>
    );
  }

  const pointBByMux = new Map(pointB?.channels.map((c) => [c.muxId, c]) ?? []);

  return (
    <section className="step-page" aria-labelledby="meter-title" data-testid="step-4-page">
      <div className="panel-card">
        <div className="panel-card-header">
          <div>
            <h1 id="meter-title" className="page-title">
              {t('meter.title')}
            </h1>
            <div className="caption-muted">
              {t('step1.effectiveSeedLabel')}: <code>{simulation.effectiveSeed}</code>
            </div>
          </div>

          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleRecordMeasurement}
              data-testid="btn-record-measurement"
            >
              {t('actions.recordMeasurement')}
            </button>
          </div>
        </div>

        {recordedFlash && (
          <div className="banner banner-success" role="status" data-testid="measurement-recorded-banner">
            {t('meter.measurementRecorded')}
          </div>
        )}

        {/* Controls row */}
        <div className="meter-controls-grid">
          <div className="form-field">
            <label htmlFor="meter-point-a">{t('meter.pointALabel')}</label>
            <select
              id="meter-point-a"
              value={pointA.pointId}
              onChange={(e) => setPointAId(e.target.value)}
              data-testid="meter-point-a"
            >
              {pointsList.map((pt) => (
                <option key={pt.pointId} value={pt.pointId}>
                  {pt.labelCa}
                </option>
              ))}
            </select>
          </div>

          <div className="meter-compare-toggle">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={compareMode}
                onChange={(e) => setCompareMode(e.target.checked)}
                data-testid="toggle-compare-ab"
              />
              <span>{t('meter.compareToggle')}</span>
            </label>
          </div>

          {compareMode && (
            <div className="form-field">
              <label htmlFor="meter-point-b">{t('meter.pointBLabel')}</label>
              <select
                id="meter-point-b"
                value={pointB?.pointId ?? ''}
                onChange={(e) => setPointBId(e.target.value)}
                data-testid="meter-point-b"
              >
                {pointsList.map((pt) => (
                  <option key={pt.pointId} value={pt.pointId}>
                    {pt.labelCa}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="meter-kpis">
            <div className="kpi-box">
              <span className="kpi-label">{t('meter.aggregatePower')} (A)</span>
              <strong className="kpi-value" data-testid="meter-agg-power-a">
                {pointA.aggregatePowerDbuv !== null
                  ? `${pointA.aggregatePowerDbuv.toFixed(1)} dBµV`
                  : '—'}
              </strong>
            </div>
            {pointB && (
              <div className="kpi-box">
                <span className="kpi-label">{t('meter.aggregatePower')} (B)</span>
                <strong className="kpi-value" data-testid="meter-agg-power-b">
                  {pointB.aggregatePowerDbuv !== null
                    ? `${pointB.aggregatePowerDbuv.toFixed(1)} dBµV`
                    : '—'}
                </strong>
              </div>
            )}
          </div>
        </div>

        {/* SVG Spectrum */}
        <SpectrumSvg pointA={pointA} pointB={pointB} />

        {/* Multiplex table with expandable trace */}
        <div className="table-scroll">
          <table className="data-table" data-testid="meter-mux-table">
            <thead>
              <tr>
                <th>{t('meter.colMux')}</th>
                <th>{t('meter.colChannelFreq')}</th>
                <th>{t('meter.colLevelA')}</th>
                {pointB && (
                  <>
                    <th>{t('meter.colLevelB')}</th>
                    <th>{t('meter.colDelta')}</th>
                  </>
                )}
                <th>{t('meter.colReliability')}</th>
                <th>{t('meter.colFlags')}</th>
                <th>{t('meter.colTrace')}</th>
              </tr>
            </thead>
            <tbody>
              {pointA.channels.map((ch) => {
                const chB = pointBByMux.get(ch.muxId);
                const delta =
                  ch.levelDbuv !== null && chB && chB.levelDbuv !== null
                    ? chB.levelDbuv - ch.levelDbuv
                    : null;
                const isExpanded = Boolean(expandedTraces[ch.muxId]);

                return (
                  <React.Fragment key={ch.muxId}>
                    <tr data-testid={`meter-row-${ch.muxId}`}>
                      <td>
                        <strong>{ch.muxId}</strong>
                      </td>
                      <td className="num-cell">
                        C{ch.channel} · {ch.frequencyMhz} MHz
                      </td>
                      <td className="num-cell">
                        {ch.levelDbuv !== null ? (
                          <strong>{ch.levelDbuv.toFixed(1)} dBµV</strong>
                        ) : (
                          <span className="caption-muted">{t('meter.absentChannel')}</span>
                        )}
                      </td>
                      {pointB && (
                        <>
                          <td className="num-cell">
                            {chB && chB.levelDbuv !== null ? (
                              <strong>{chB.levelDbuv.toFixed(1)} dBµV</strong>
                            ) : (
                              <span className="caption-muted">{t('meter.absentChannel')}</span>
                            )}
                          </td>
                          <td className="num-cell">
                            {delta !== null ? (
                              <strong className={delta >= 0 ? 'delta-pos' : 'delta-neg'}>
                                {delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} dB
                              </strong>
                            ) : (
                              '—'
                            )}
                          </td>
                        </>
                      )}
                      <td>
                        <span className={`badge ${ch.reliable ? 'badge-ok' : 'badge-error'}`}>
                          {ch.reliable ? t('meter.reliable') : t('meter.unreliable')}
                        </span>
                      </td>
                      <td>
                        <div className="flags-cell">
                          {ch.overloadFlags.map((flag) => (
                            <span key={flag} className="badge badge-warn">
                              {t(`meter.overloadLabels.${flag}`)}
                            </span>
                          ))}
                          {ch.absentReason && (
                            <span className="caption-muted">{ch.absentReason}</span>
                          )}
                          {ch.overloadFlags.length === 0 && !ch.absentReason && '—'}
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => toggleTrace(ch.muxId)}
                          aria-expanded={isExpanded}
                          data-testid={`btn-trace-${ch.muxId}`}
                        >
                          {isExpanded ? t('meter.hideTrace') : t('meter.viewTrace')}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="trace-row" data-testid={`trace-panel-${ch.muxId}`}>
                        <td colSpan={pointB ? 8 : 6}>
                          {ch.trace.length === 0 ? (
                            <p className="caption-muted">Cap etapa recorreguda per a aquest múltiplex.</p>
                          ) : (
                            <table className="data-table compact-table trace-subtable">
                              <thead>
                                <tr>
                                  <th>{t('meter.traceStage')}</th>
                                  <th>{t('meter.traceDelta')}</th>
                                  <th>{t('meter.traceAfter')}</th>
                                  <th>Notes</th>
                                </tr>
                              </thead>
                              <tbody>
                                {ch.trace.map((step, idx) => (
                                  <tr key={`${step.stageLabel}-${idx}`}>
                                    <td>
                                      {step.stageLabel}{' '}
                                      {step.isDidacticEstimate && (
                                        <span className="badge badge-didactic">
                                          {t('meter.traceDidacticTag')}
                                        </span>
                                      )}
                                    </td>
                                    <td className="num-cell">
                                      {step.deltaDb >= 0
                                        ? `+${step.deltaDb.toFixed(2)}`
                                        : step.deltaDb.toFixed(2)}{' '}
                                      dB
                                    </td>
                                    <td className="num-cell">
                                      {step.levelAfterDbuv.toFixed(2)} dBµV
                                    </td>
                                    <td>{step.note ?? '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
