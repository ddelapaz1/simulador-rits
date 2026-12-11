import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { CatalogEquipmentModel, ProjectDocument } from '../contracts';
import { formatReference } from '../catalog/classify';
import { channelCenterFreqMhz } from '../contracts';
import { useProjectStore } from '../state/useProjectStore';
import { EquipmentIllustration } from './EquipmentIllustration';

export interface InspectorPanelProps {
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onOpenDatasheet: (model: CatalogEquipmentModel) => void;
}

function formatUhfInputShort(portId: string): string {
  const match = /^rf_in_uhf(\d+)$/i.exec(portId);
  if (match) return `UHF ${match[1]}`;
  return portId.replace(/^rf_in_?/i, '').toUpperCase() || 'UHF';
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onOpenDatasheet,
}) => {
  const { t } = useTranslation();
  const {
    state,
    catalogMap,
    updateNodeSettings,
    nudgeNode,
    removeEquipment,
    removeLink,
    flipZBridge,
    updateLinkLength,
  } = useProjectStore();
  const { project, simulation } = state;

  const sliderSnapshotRef = useRef<ProjectDocument | null>(null);
  const labelSnapshotRef = useRef<ProjectDocument | null>(null);

  useEffect(() => {
    sliderSnapshotRef.current = null;
    labelSnapshotRef.current = null;
  }, [selectedNodeId]);

  const selectedNode = project.nodes.find((n) => n.id === selectedNodeId);
  const selectedModel = selectedNode ? catalogMap[selectedNode.modelId] : undefined;
  const selectedEdge = project.links.find((l) => l.id === selectedEdgeId);

  if (selectedEdge && !selectedNode) {
    const linkModel = selectedEdge.catalogModelId
      ? catalogMap[selectedEdge.catalogModelId]
      : undefined;
    const linkErrors = simulation.wiringErrors.filter((e) => e.linkId === selectedEdge.id);

    return (
      <aside className="inspector-panel" aria-label={t('inspector.linkInspectorTitle')} data-testid="inspector-panel">
        <div className="panel-section-header">
          <h2 className="sidebar-title">{t('inspector.linkInspectorTitle')}</h2>
          <span className="badge badge-neutral">{selectedEdge.id}</span>
        </div>

        <div className="inspector-scroll">
          <div className="inspector-block">
            <div className="kv-row">
              <span>{t('wiring.linkType')}:</span>
              <strong>{t(`wiring.linkTypes.${selectedEdge.linkType}`)}</strong>
            </div>
            <div className="kv-row">
              <span>Origen:</span>
              <code>
                {selectedEdge.sourceNodeId}:{selectedEdge.sourcePortId}
              </code>
            </div>
            <div className="kv-row">
              <span>Destí:</span>
              <code>
                {selectedEdge.targetNodeId}:{selectedEdge.targetPortId}
              </code>
            </div>
            {linkModel && (
              <div className="kv-row">
                <span>Model:</span>
                <span>
                  {linkModel.manufacturer} {formatReference(linkModel)}
                </span>
              </div>
            )}
          </div>

          {selectedEdge.linkType === 'coax_rg6' && (
            <div className="inspector-block">
              <div className="form-field">
                <label htmlFor="inspector-link-length">{t('wiring.lengthMeters')}</label>
                <input
                  id="inspector-link-length"
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={selectedEdge.lengthMeters ?? 1}
                  onChange={(e) =>
                    updateLinkLength(selectedEdge.id, Math.max(0.5, Number(e.target.value) || 1))
                  }
                  data-testid="inspector-link-length"
                />
              </div>
            </div>
          )}

          {linkErrors.length > 0 && (
            <div className="alert alert-error">
              {linkErrors.map((err) => (
                <div key={err.id}>{err.messageCa}</div>
              ))}
            </div>
          )}

          {selectedEdge.linkType === 'bridge_z' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-full"
              onClick={() => flipZBridge(selectedEdge.id)}
              data-testid="btn-inspector-flip-bridge"
            >
              ⟲ {t('contextMenu.flipBridge')}
            </button>
          )}

          <button
            type="button"
            className="btn btn-danger btn-sm btn-full"
            onClick={() => {
              removeLink(selectedEdge.id);
              onSelectEdge(null);
            }}
            data-testid="btn-delete-link"
          >
            {t('actions.removeLink')}
          </button>
        </div>
      </aside>
    );
  }

  if (!selectedNode || !selectedModel) {
    return (
      <aside className="inspector-panel" aria-label={t('inspector.title')} data-testid="inspector-panel">
        <div className="panel-section-header">
          <h2 className="sidebar-title">{t('inspector.title')}</h2>
        </div>
        <div className="inspector-scroll">
          <div className="inspector-empty-box">
            <strong>{t('inspector.noSelectionTitle')}</strong>
            <p className="caption-muted">{t('inspector.noSelectionHint')}</p>
          </div>

          <div className="inspector-block">
            <h3>
              {t('inspector.placedNodesList')} ({project.nodes.length})
            </h3>
            {project.nodes.length === 0 ? (
              <p className="caption-muted">—</p>
            ) : (
              <ul className="inspector-node-picker">
                {project.nodes.map((node) => {
                  const m = catalogMap[node.modelId];
                  return (
                    <li key={node.id}>
                      <button
                        type="button"
                        className="node-picker-btn"
                        onClick={() => onSelectNode(node.id)}
                        data-testid={`pick-node-${node.id}`}
                      >
                        <strong>{node.id}</strong>
                        <span>{m?.nameCa ?? node.modelId}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>
    );
  }

  const nodeEquipDiags = simulation.equipmentDiagnostics.filter((d) => d.nodeId === selectedNode.id);
  const nodeWiringDiags = simulation.wiringErrors.filter((d) => d.nodeId === selectedNode.id);
  const isUnpowered =
    selectedModel.subtype === 'power_supply'
      ? simulation.powerSummary.some((p) => p.psuNodeId === selectedNode.id && p.failedByFault)
      : nodeEquipDiags.some((d) => d.code === 'unpowered');

  const captureSliderSnapshot = () => {
    if (!sliderSnapshotRef.current) {
      sliderSnapshotRef.current = project;
    }
  };
  const commitSliderSetting = (patch: {
    gainDb?: number;
    targetOutputDbuv?: number;
    attenuationDb?: number;
  }) => {
    const pastSnapshot = sliderSnapshotRef.current;
    sliderSnapshotRef.current = null;
    if (pastSnapshot) {
      updateNodeSettings(selectedNode.id, patch, {
        recordHistory: true,
        logChange: true,
        pastSnapshot,
      });
    }
  };

  const connectedLinks = project.links.filter(
    (l) => l.sourceNodeId === selectedNode.id || l.targetNodeId === selectedNode.id,
  );

  const [minCh, maxCh] = selectedModel.rfSpecs.channelsSupported ?? [21, 48];
  const channelOptions: number[] = [];
  for (let ch = minCh; ch <= maxCh; ch += 1) channelOptions.push(ch);

  const gainRange = selectedModel.rfSpecs.gainRegulationRangeDb;
  const gainStep = selectedModel.rfSpecs.gainStepDb ?? 0.5;
  const targetOutputRange = selectedModel.rfSpecs.targetOutputRangeDbuv;
  const attRange = selectedModel.rfSpecs.variableAttenuationRangeDb;

  const isProgrammable = selectedModel.family === 'programmable';
  const canUseAutoOutput = Boolean(isProgrammable && targetOutputRange);
  const canToggleProgrammableMode = Boolean(canUseAutoOutput && gainRange);
  const isAutoOutputActive = Boolean(
    canUseAutoOutput && (selectedNode.settings.targetOutputDbuv !== undefined || !gainRange),
  );
  const nodeProgrammableFilters = simulation.programmableFilters?.[selectedNode.id] ?? [];
  const hasMultipleFilterInputs =
    new Set(nodeProgrammableFilters.map((f) => f.inputPortId)).size > 1;

  return (
    <aside className="inspector-panel" aria-label={t('inspector.title')} data-testid="inspector-panel">
      <div className="panel-section-header">
        <div>
          <h2 className="sidebar-title">{selectedNode.id}</h2>
          <div className="caption-muted">
            {selectedModel.manufacturer} · {formatReference(selectedModel)}
          </div>
        </div>
        <div className="inspector-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => onOpenDatasheet(selectedModel)}
            data-testid="btn-inspector-datasheet"
          >
            {t('actions.datasheet')}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => onSelectNode(null)}
            aria-label={t('inspector.backToList')}
            title={t('inspector.backToList')}
            data-testid="btn-inspector-deselect"
          >
            ×
          </button>
        </div>
      </div>

      <div className="inspector-scroll">
        <div className="inspector-illustration-card">
          <EquipmentIllustration
            model={selectedModel}
            settings={selectedNode.settings}
            powered={!isUnpowered}
          />
          <div className="caption-muted">{t('inspector.illustrationCaption')}</div>
        </div>

        {(nodeEquipDiags.length > 0 || nodeWiringDiags.length > 0) && (
          <div className="inspector-block">
            <h3>{t('inspector.diagnosticsSection')}</h3>
            <div className="diag-stack">
              {nodeEquipDiags.map((d, i) => (
                <div
                  key={`${d.code}-${i}`}
                  className={`alert ${d.severity === 'error' ? 'alert-error' : 'alert-warning'}`}
                >
                  {d.messageCa}
                </div>
              ))}
              {nodeWiringDiags.map((w) => (
                <div
                  key={w.id}
                  className={`alert ${w.severity === 'error' ? 'alert-error' : 'alert-warning'}`}
                >
                  {w.messageCa}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="inspector-block">
          <h3>{t('inspector.settingsSection')}</h3>

          {(selectedModel.family === 'monocanal' ||
            selectedModel.family === 'broadband' ||
            selectedModel.family === 'programmable') && (
            <>
              {selectedModel.family === 'monocanal' && (
                selectedModel.rfSpecs.serviceBand ? (
                  <p className="form-hint" data-testid="inspector-band-note">
                    {t('inspector.serviceBandNote')}
                  </p>
                ) : (
                  <div className="form-field">
                    <label htmlFor="inspector-channel">{t('inspector.channelLabel')}</label>
                    <select
                      id="inspector-channel"
                      value={selectedNode.settings.channel ?? minCh}
                      onChange={(e) =>
                        updateNodeSettings(selectedNode.id, { channel: Number(e.target.value) })
                      }
                      data-testid="inspector-channel-select"
                    >
                      {channelOptions.map((ch) => (
                        <option key={ch} value={ch}>
                          C{ch} ({channelCenterFreqMhz(ch)} MHz)
                        </option>
                      ))}
                    </select>
                  </div>
                )
              )}

              {selectedModel.family === 'broadband' &&
                selectedModel.rfSpecs.serviceBand === 'SAT_FI' && (
                  <p className="form-hint" data-testid="inspector-fi-note">
                    {t('inspector.fiAmplifierNote')}
                  </p>
                )}

              {selectedModel.family === 'programmable' && (
                <p className="form-hint" data-testid="inspector-programmable-note">
                  {t('inspector.programmableCagNote')}
                </p>
              )}

              {canToggleProgrammableMode && targetOutputRange && gainRange && (
                <div className="form-field">
                  <span className="form-field-label">{t('inspector.programmableModeLabel')}</span>
                  <div
                    className="segmented-toggle"
                    role="group"
                    aria-label={t('inspector.programmableModeLabel')}
                    data-testid="inspector-programmable-mode-toggle"
                  >
                    <button
                      type="button"
                      className={`segmented-toggle-btn ${isAutoOutputActive ? 'active' : ''}`}
                      aria-pressed={isAutoOutputActive}
                      onClick={() => {
                        if (!isAutoOutputActive) {
                          const defaultTarget = Math.min(
                            targetOutputRange[1],
                            Math.max(targetOutputRange[0], 100),
                          );
                          updateNodeSettings(selectedNode.id, {
                            targetOutputDbuv: defaultTarget,
                            gainDb: undefined,
                          });
                        }
                      }}
                      data-testid="btn-prog-mode-auto"
                    >
                      {t('inspector.programmableModeAuto')}
                    </button>
                    <button
                      type="button"
                      className={`segmented-toggle-btn ${!isAutoOutputActive ? 'active' : ''}`}
                      aria-pressed={!isAutoOutputActive}
                      onClick={() => {
                        if (isAutoOutputActive) {
                          const defaultGain = selectedModel.rfSpecs.nominalGainDb ?? gainRange[1];
                          updateNodeSettings(selectedNode.id, {
                            targetOutputDbuv: undefined,
                            gainDb: Math.min(gainRange[1], Math.max(gainRange[0], defaultGain)),
                          });
                        }
                      }}
                      data-testid="btn-prog-mode-manual"
                    >
                      {t('inspector.programmableModeManual')}
                    </button>
                  </div>
                </div>
              )}

              {isAutoOutputActive && targetOutputRange ? (
                <>
                  <div className="form-field">
                    <label htmlFor="inspector-target-output-num">
                      {t('inspector.targetOutputLabel')} ({targetOutputRange[0]}–{targetOutputRange[1]} dBµV)
                    </label>
                    <div className="slider-number-row">
                      <input
                        type="range"
                        min={targetOutputRange[0]}
                        max={targetOutputRange[1]}
                        step={0.5}
                        value={selectedNode.settings.targetOutputDbuv ?? targetOutputRange[0]}
                        onPointerDown={captureSliderSnapshot}
                        onMouseDown={captureSliderSnapshot}
                        onKeyDown={captureSliderSnapshot}
                        onChange={(e) =>
                          updateNodeSettings(
                            selectedNode.id,
                            { targetOutputDbuv: Number(e.target.value) },
                            { recordHistory: false, logChange: false },
                          )
                        }
                        onPointerUp={(e) =>
                          commitSliderSetting({
                            targetOutputDbuv: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        onMouseUp={(e) =>
                          commitSliderSetting({
                            targetOutputDbuv: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        onKeyUp={(e) =>
                          commitSliderSetting({
                            targetOutputDbuv: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        onBlur={(e) =>
                          commitSliderSetting({
                            targetOutputDbuv: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        aria-label={t('inspector.targetOutputLabel')}
                        data-testid="inspector-target-output-slider"
                      />
                      <input
                        id="inspector-target-output-num"
                        type="number"
                        min={targetOutputRange[0]}
                        max={targetOutputRange[1]}
                        step={0.5}
                        value={selectedNode.settings.targetOutputDbuv ?? targetOutputRange[0]}
                        onChange={(e) =>
                          updateNodeSettings(selectedNode.id, {
                            targetOutputDbuv: Number(e.target.value),
                          })
                        }
                        data-testid="inspector-target-output-input"
                      />
                    </div>
                  </div>

                  <div
                    className="prog-filters-card"
                    data-testid="inspector-programmable-filters"
                  >
                    <div className="prog-filters-header">
                      <span className="prog-filters-title">
                        {t('inspector.programmableFiltersTitle')}
                      </span>
                      <span
                        className="badge badge-neutral"
                        data-testid="inspector-programmable-filters-count"
                      >
                        {selectedModel.rfSpecs.filterCount
                          ? t('inspector.programmableFiltersCount', {
                              used: nodeProgrammableFilters.length,
                              max: selectedModel.rfSpecs.filterCount,
                            })
                          : String(nodeProgrammableFilters.length)}
                      </span>
                    </div>

                    {nodeProgrammableFilters.length === 0 ? (
                      <p
                        className="caption-muted prog-filters-empty"
                        data-testid="inspector-programmable-filters-empty"
                      >
                        {t('inspector.programmableFiltersEmpty')}
                      </p>
                    ) : (
                      <>
                        <table
                          className="prog-filters-table"
                          data-testid="inspector-programmable-filters-table"
                        >
                          <thead>
                            <tr>
                              <th>{t('inspector.programmableFilterColFilter')}</th>
                              <th className="num">{t('inspector.programmableFilterColIn')}</th>
                              <th className="num">{t('inspector.programmableFilterColGain')}</th>
                              <th className="num">{t('inspector.programmableFilterColOut')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {nodeProgrammableFilters.map((f) => {
                              const gainText =
                                f.gainDb >= 0 ? `+${f.gainDb.toFixed(1)}` : f.gainDb.toFixed(1);
                              const clampTitle =
                                f.clamped === 'max_gain'
                                  ? t('inspector.programmableFilterClampedMax')
                                  : f.clamped === 'min_gain'
                                    ? t('inspector.programmableFilterClampedMin')
                                    : undefined;
                              return (
                                <tr
                                  key={`${f.inputPortId}-${f.channel}-${f.muxId}`}
                                  data-testid={`prog-filter-row-C${f.channel}`}
                                >
                                  <td>
                                    <div className="prog-filter-main">
                                      <span className="prog-filter-id">F{f.filterIndex}</span>
                                      <strong>C{f.channel}</strong>
                                    </div>
                                    <div
                                      className="prog-filter-sub"
                                      title={`${f.muxId} · ${f.frequencyMhz} MHz · ${formatUhfInputShort(f.inputPortId)}`}
                                    >
                                      {f.muxId}
                                      {hasMultipleFilterInputs
                                        ? ` · ${formatUhfInputShort(f.inputPortId)}`
                                        : ''}
                                    </div>
                                  </td>
                                  <td className="num">{f.inputLevelDbuv.toFixed(1)}</td>
                                  <td
                                    className={`num prog-filter-gain ${f.clamped !== 'none' ? 'clamped' : ''}`}
                                    title={clampTitle}
                                  >
                                    {gainText}
                                    {f.clamped !== 'none' && (
                                      <span className="prog-filter-clamp-icon" aria-label={clampTitle}>
                                        ⚠
                                      </span>
                                    )}
                                  </td>
                                  <td className="num">{f.outputLevelDbuv.toFixed(1)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        <div className="caption-muted prog-filters-footnote">
                          {t('inspector.programmableFiltersUnitsNote')}
                        </div>
                      </>
                    )}
                  </div>
                </>
              ) : (
                gainRange && (
                  <div className="form-field">
                    <label htmlFor="inspector-gain-num">
                      {t('inspector.gainLabel')} ({gainRange[0]}–{gainRange[1]} dB)
                    </label>
                    <div className="slider-number-row">
                      <input
                        type="range"
                        min={gainRange[0]}
                        max={gainRange[1]}
                        step={gainStep}
                        value={selectedNode.settings.gainDb ?? gainRange[1]}
                        onPointerDown={captureSliderSnapshot}
                        onMouseDown={captureSliderSnapshot}
                        onKeyDown={captureSliderSnapshot}
                        onChange={(e) =>
                          updateNodeSettings(
                            selectedNode.id,
                            { gainDb: Number(e.target.value) },
                            { recordHistory: false, logChange: false },
                          )
                        }
                        onPointerUp={(e) =>
                          commitSliderSetting({
                            gainDb: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        onMouseUp={(e) =>
                          commitSliderSetting({
                            gainDb: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        onKeyUp={(e) =>
                          commitSliderSetting({
                            gainDb: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        onBlur={(e) =>
                          commitSliderSetting({
                            gainDb: Number((e.target as HTMLInputElement).value),
                          })
                        }
                        aria-label={t('inspector.gainLabel')}
                        data-testid="inspector-gain-slider"
                      />
                      <input
                        id="inspector-gain-num"
                        type="number"
                        min={gainRange[0]}
                        max={gainRange[1]}
                        step={gainStep}
                        value={selectedNode.settings.gainDb ?? gainRange[1]}
                        onChange={(e) =>
                          updateNodeSettings(selectedNode.id, { gainDb: Number(e.target.value) })
                        }
                        data-testid="inspector-gain-input"
                      />
                    </div>
                  </div>
                )
              )}
            </>
          )}

          {selectedModel.subtype === 'attenuator_variable' && attRange && (
            <div className="form-field">
              <label htmlFor="inspector-att-num">
                {t('inspector.attenuationLabel')} ({attRange[0]}–{attRange[1]} dB)
              </label>
              <div className="slider-number-row">
                <input
                  type="range"
                  min={attRange[0]}
                  max={attRange[1]}
                  step={0.5}
                  value={selectedNode.settings.attenuationDb ?? attRange[0]}
                  onPointerDown={captureSliderSnapshot}
                  onMouseDown={captureSliderSnapshot}
                  onKeyDown={captureSliderSnapshot}
                  onChange={(e) =>
                    updateNodeSettings(
                      selectedNode.id,
                      { attenuationDb: Number(e.target.value) },
                      { recordHistory: false, logChange: false },
                    )
                  }
                  onPointerUp={(e) =>
                    commitSliderSetting({
                      attenuationDb: Number((e.target as HTMLInputElement).value),
                    })
                  }
                  onMouseUp={(e) =>
                    commitSliderSetting({
                      attenuationDb: Number((e.target as HTMLInputElement).value),
                    })
                  }
                  onKeyUp={(e) =>
                    commitSliderSetting({
                      attenuationDb: Number((e.target as HTMLInputElement).value),
                    })
                  }
                  onBlur={(e) =>
                    commitSliderSetting({
                      attenuationDb: Number((e.target as HTMLInputElement).value),
                    })
                  }
                  aria-label={t('inspector.attenuationLabel')}
                  data-testid="inspector-att-slider"
                />
                <input
                  id="inspector-att-num"
                  type="number"
                  min={attRange[0]}
                  max={attRange[1]}
                  step={0.5}
                  value={selectedNode.settings.attenuationDb ?? attRange[0]}
                  onChange={(e) =>
                    updateNodeSettings(selectedNode.id, { attenuationDb: Number(e.target.value) })
                  }
                  data-testid="inspector-att-input"
                />
              </div>
            </div>
          )}

          {selectedModel.subtype === 'attenuator_fixed' &&
            selectedModel.rfSpecs.fixedAttenuationDb !== undefined && (
              <div className="kv-row">
                <span>{t('inspector.fixedAttenuationLabel')}:</span>
                <strong>−{selectedModel.rfSpecs.fixedAttenuationDb} dB</strong>
              </div>
            )}

          <div className="form-field">
            <label htmlFor="inspector-custom-label">{t('inspector.customLabel')}</label>
            <input
              id="inspector-custom-label"
              type="text"
              value={selectedNode.settings.label ?? ''}
              placeholder={selectedNode.id}
              onFocus={() => {
                if (!labelSnapshotRef.current) {
                  labelSnapshotRef.current = project;
                }
              }}
              onChange={(e) =>
                updateNodeSettings(
                  selectedNode.id,
                  { label: e.target.value },
                  { recordHistory: false, logChange: false },
                )
              }
              onBlur={(e) => {
                const pastSnapshot = labelSnapshotRef.current;
                labelSnapshotRef.current = null;
                if (pastSnapshot) {
                  updateNodeSettings(
                    selectedNode.id,
                    { label: e.target.value },
                    { recordHistory: true, logChange: false, pastSnapshot },
                  );
                }
              }}
              data-testid="inspector-custom-label"
            />
          </div>
        </div>

        <div className="inspector-block">
          <h3>{t('inspector.positionSection')}</h3>
          <div className="nudge-row">
            {selectedNode.mount ? (
              <span className="nudge-coords" data-testid="inspector-rack-slot">
                {t('inspector.rackPosition', {
                  rack: selectedNode.mount.rackNodeId,
                  slot: selectedNode.mount.slot + 1,
                  total:
                    catalogMap[
                      project.nodes.find((n) => n.id === selectedNode.mount?.rackNodeId)?.modelId ?? ''
                    ]?.rackSpec?.slots ?? '?',
                })}
              </span>
            ) : (
              <span className="nudge-coords">
                X: {Math.round(selectedNode.position.x)} · Y: {Math.round(selectedNode.position.y)}
              </span>
            )}
            <div className="nudge-buttons">
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => nudgeNode(selectedNode.id, -20, 0)}
                aria-label={t('inspector.nudgeLeft')}
                data-testid="nudge-left"
              >
                ←
              </button>
              {!selectedNode.mount && (
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => nudgeNode(selectedNode.id, 0, -20)}
                aria-label={t('inspector.nudgeUp')}
                data-testid="nudge-up"
              >
                ↑
              </button>
              )}
              {!selectedNode.mount && (
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => nudgeNode(selectedNode.id, 0, 20)}
                aria-label={t('inspector.nudgeDown')}
                data-testid="nudge-down"
              >
                ↓
              </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => nudgeNode(selectedNode.id, 20, 0)}
                aria-label={t('inspector.nudgeRight')}
                data-testid="nudge-right"
              >
                →
              </button>
            </div>
          </div>
        </div>

        <div className="inspector-block">
          <h3>{t('inspector.connectedLinksSection')} ({connectedLinks.length})</h3>
          {connectedLinks.length === 0 ? (
            <p className="caption-muted">—</p>
          ) : (
            <ul className="inspector-links-list">
              {connectedLinks.map((link) => (
                <li key={link.id}>
                  <div className="inspector-link-line">
                    <span>
                      {link.sourceNodeId}:{link.sourcePortId} → {link.targetNodeId}:{link.targetPortId}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-xs"
                      onClick={() => removeLink(link.id)}
                    >
                      ×
                    </button>
                  </div>
                  {link.linkType === 'coax_rg6' && (
                    <div className="inspector-link-len">
                      <label htmlFor={`len-${link.id}`}>{t('wiring.lengthMeters')}</label>
                      <input
                        id={`len-${link.id}`}
                        type="number"
                        min={0.5}
                        max={100}
                        step={0.5}
                        value={link.lengthMeters ?? 1}
                        onChange={(e) =>
                          updateLinkLength(link.id, Math.max(0.5, Number(e.target.value) || 1))
                        }
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="inspector-footer-actions">
          <button
            type="button"
            className="btn btn-danger btn-sm btn-full"
            onClick={() => {
              removeEquipment(selectedNode.id);
              onSelectNode(null);
            }}
            data-testid="btn-delete-node"
          >
            {t('inspector.deleteEquipment')}
          </button>
        </div>
      </div>
    </aside>
  );
};
