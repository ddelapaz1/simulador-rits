import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getActivePhase1Catalog } from '../catalog';
import type { CatalogEquipmentModel, LinkType, PortSpec } from '../contracts';
import { validateLink } from '../domain';
import { alignFreeNodeForZBridge } from '../domain/rack/zBridges';
import { useProjectStore } from '../state/useProjectStore';

export interface WiringAssistantProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  preferredLinkModel: CatalogEquipmentModel | null;
  wiringErrorBanner: string | null;
  onSetWiringErrorBanner: (msg: string | null) => void;
  onPendingSourceChange: (src: { nodeId: string; portId: string } | null) => void;
}

function suggestLinkType(sourcePort?: PortSpec, targetPort?: PortSpec): LinkType {
  if (!sourcePort || !targetPort) return 'coax_rg6';
  if (sourcePort.role === 'dc_power' || targetPort.role === 'dc_power') return 'dc_power';
  if (
    sourcePort.acceptedLinkTypes.includes('bridge_z') &&
    targetPort.acceptedLinkTypes.includes('bridge_z') &&
    sourcePort.zBridgeFamily &&
    sourcePort.zBridgeFamily === targetPort.zBridgeFamily
  ) {
    return 'bridge_z';
  }
  if (
    sourcePort.connector === 'F_male' ||
    targetPort.connector === 'F_male' ||
    sourcePort.connector === 'IEC_male' ||
    targetPort.connector === 'IEC_male' ||
    (sourcePort.acceptedLinkTypes.includes('direct_f') &&
      targetPort.acceptedLinkTypes.includes('direct_f') &&
      !sourcePort.acceptedLinkTypes.includes('coax_rg6'))
  ) {
    return 'direct_f';
  }
  return 'coax_rg6';
}

export const WiringAssistant: React.FC<WiringAssistantProps> = ({
  expanded,
  onToggleExpanded,
  preferredLinkModel,
  wiringErrorBanner,
  onSetWiringErrorBanner,
  onPendingSourceChange,
}) => {
  const { t } = useTranslation();
  const { state, catalogMap, addLink, removeLink } = useProjectStore();
  const { project, simulation } = state;

  const [sourceNodeId, setSourceNodeId] = useState('');
  const [sourcePortId, setSourcePortId] = useState('');
  const [targetNodeId, setTargetNodeId] = useState('');
  const [targetPortId, setTargetPortId] = useState('');
  const [linkType, setLinkType] = useState<LinkType>('coax_rg6');
  const [catalogModelId, setCatalogModelId] = useState('');
  const [lengthMeters, setLengthMeters] = useState<number>(5);

  const catalog = useMemo(() => getActivePhase1Catalog(), []);
  const coaxModels = useMemo(() => catalog.filter((m) => m.subtype === 'coax_rg6'), [catalog]);
  const bridgeModels = useMemo(() => catalog.filter((m) => m.subtype === 'bridge_z'), [catalog]);
  const wireableNodes = useMemo(
    () => project.nodes.filter((n) => (catalogMap[n.modelId]?.ports.length ?? 0) > 0),
    [project.nodes, catalogMap],
  );

  // Apply preferred link model clicked from catalog
  useEffect(() => {
    if (!preferredLinkModel) return;
    if (preferredLinkModel.subtype === 'coax_rg6') {
      setLinkType('coax_rg6');
      setCatalogModelId(preferredLinkModel.id);
    } else if (preferredLinkModel.subtype === 'bridge_z') {
      setLinkType('bridge_z');
      setCatalogModelId(preferredLinkModel.id);
    }
  }, [preferredLinkModel]);

  const sourceNode = project.nodes.find((n) => n.id === sourceNodeId);
  const targetNode = project.nodes.find((n) => n.id === targetNodeId);
  const sourceModel = sourceNode ? catalogMap[sourceNode.modelId] : undefined;
  const targetModel = targetNode ? catalogMap[targetNode.modelId] : undefined;
  const sourcePorts = useMemo(() => sourceModel?.ports ?? [], [sourceModel]);
  const targetPorts = useMemo(() => targetModel?.ports ?? [], [targetModel]);

  const sourcePort = sourcePorts.find((p) => p.id === sourcePortId);
  const targetPort = targetPorts.find((p) => p.id === targetPortId);

  // Sync valid port selections when nodes change
  useEffect(() => {
    if (sourceNode && !sourcePorts.some((p) => p.id === sourcePortId)) {
      setSourcePortId(sourcePorts[0]?.id ?? '');
    } else if (!sourceNode && sourcePortId) {
      setSourcePortId('');
    }
  }, [sourceNode, sourcePorts, sourcePortId]);

  useEffect(() => {
    if (targetNode && !targetPorts.some((p) => p.id === targetPortId)) {
      setTargetPortId(targetPorts[0]?.id ?? '');
    } else if (!targetNode && targetPortId) {
      setTargetPortId('');
    }
  }, [targetNode, targetPorts, targetPortId]);

  // Notify canvas of pending source port for inline compatibility highlights
  useEffect(() => {
    if (expanded && sourceNodeId && sourcePortId) {
      onPendingSourceChange({ nodeId: sourceNodeId, portId: sourcePortId });
    } else {
      onPendingSourceChange(null);
    }
  }, [expanded, sourceNodeId, sourcePortId, onPendingSourceChange]);

  // Auto-suggest link type when both ports are picked
  useEffect(() => {
    if (!sourcePort || !targetPort) return;
    const suggested = suggestLinkType(sourcePort, targetPort);
    setLinkType(suggested);
  }, [sourcePort, targetPort]);

  // Auto-pick compatible cable or bridge model
  useEffect(() => {
    if (linkType === 'coax_rg6') {
      if (!coaxModels.some((m) => m.id === catalogModelId)) {
        setCatalogModelId(coaxModels[0]?.id ?? '');
      }
    } else if (linkType === 'bridge_z') {
      const zFam = sourcePort?.zBridgeFamily ?? targetPort?.zBridgeFamily;
      const matchingBridge =
        bridgeModels.find((m) => m.rfSpecs.zBridgeFamily === zFam) ?? bridgeModels[0];
      if (matchingBridge && (!catalogModelId || !bridgeModels.some((m) => m.id === catalogModelId))) {
        setCatalogModelId(matchingBridge.id);
      } else if (matchingBridge && zFam) {
        const current = bridgeModels.find((m) => m.id === catalogModelId);
        if (current && current.rfSpecs.zBridgeFamily !== zFam) {
          setCatalogModelId(matchingBridge.id);
        }
      }
    } else {
      setCatalogModelId('');
    }
  }, [linkType, coaxModels, bridgeModels, catalogModelId, sourcePort, targetPort]);

  const previewValidation = useMemo(() => {
    if (!sourceNode || !sourcePort || !targetNode || !targetPort) return null;
    const candidate = {
      id: 'preview',
      sourceNodeId: sourceNode.id,
      sourcePortId: sourcePort.id,
      targetNodeId: targetNode.id,
      targetPortId: targetPort.id,
      linkType,
      ...(catalogModelId ? { catalogModelId } : {}),
      ...(linkType === 'coax_rg6' ? { lengthMeters } : {}),
    };
    const res = validateLink({
      candidate,
      nodes: project.nodes,
      existingLinks: project.links,
      catalogMap,
    });
    if (!res.valid && linkType === 'bridge_z') {
      const aligned = alignFreeNodeForZBridge(project.nodes, project.links, candidate, catalogMap);
      if (aligned) {
        return validateLink({
          candidate,
          nodes: aligned,
          existingLinks: project.links,
          catalogMap,
        });
      }
    }
    return res;
  }, [
    sourceNode,
    sourcePort,
    targetNode,
    targetPort,
    linkType,
    catalogModelId,
    lengthMeters,
    catalogMap,
    project.nodes,
    project.links,
  ]);

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addLink({
      sourceNodeId,
      sourcePortId,
      targetNodeId,
      targetPortId,
      linkType,
      ...(catalogModelId ? { catalogModelId } : {}),
      ...(linkType === 'coax_rg6' ? { lengthMeters } : {}),
    });
    if (!res.ok) {
      onSetWiringErrorBanner(res.errorMessage ?? 'Enllaç incompatible.');
    } else {
      onSetWiringErrorBanner(null);
    }
  };

  return (
    <div className="wiring-assistant" data-testid="wiring-assistant">
      <div className="wiring-assistant-bar">
        <button
          type="button"
          className="btn btn-secondary btn-xs"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          data-testid="btn-toggle-wiring-assistant"
        >
          {expanded ? `▾ ${t('wiring.toggleClose')}` : `▸ ${t('wiring.toggleOpen')}`}
        </button>

        <div className="wiring-summary-pills">
          <span className="pill-neutral">
            {t('workspace.linkCount')}: <strong>{project.links.length}</strong>
          </span>
          {simulation.wiringErrors.length > 0 ? (
            <span className="pill-error" data-testid="wiring-errors-badge">
              {simulation.wiringErrors.length} {t('workspace.wiringIssuesCount').toLowerCase()}
            </span>
          ) : (
            <span className="pill-ok">{t('wiring.noWiringErrors')}</span>
          )}
        </div>
      </div>

      {wiringErrorBanner && (
        <div className="banner banner-error banner-compact" role="alert" data-testid="wiring-error-banner">
          <span>{wiringErrorBanner}</span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => onSetWiringErrorBanner(null)}
          >
            {t('actions.close')}
          </button>
        </div>
      )}

      {expanded && (
        <div className="wiring-drawer-body">
          <form className="wiring-form-grid" onSubmit={handleConnect}>
            <div className="form-field">
              <label htmlFor="wire-src-node">{t('wiring.sourceNode')}</label>
              <select
                id="wire-src-node"
                value={sourceNodeId}
                onChange={(e) => setSourceNodeId(e.target.value)}
                data-testid="wiring-source-node"
              >
                <option value="">{t('wiring.selectPlaceholder')}</option>
                {wireableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id} ({catalogMap[n.modelId]?.reference ?? n.modelId})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="wire-src-port">{t('wiring.sourcePort')}</label>
              <select
                id="wire-src-port"
                value={sourcePortId}
                onChange={(e) => setSourcePortId(e.target.value)}
                disabled={sourcePorts.length === 0}
                data-testid="wiring-source-port"
              >
                <option value="">{t('wiring.selectPlaceholder')}</option>
                {sourcePorts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.labelCa} ({p.role === 'dc_power' ? 'CC' : 'RF'})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="wire-tgt-node">{t('wiring.targetNode')}</label>
              <select
                id="wire-tgt-node"
                value={targetNodeId}
                onChange={(e) => setTargetNodeId(e.target.value)}
                data-testid="wiring-target-node"
              >
                <option value="">{t('wiring.selectPlaceholder')}</option>
                {wireableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id} ({catalogMap[n.modelId]?.reference ?? n.modelId})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="wire-tgt-port">{t('wiring.targetPort')}</label>
              <select
                id="wire-tgt-port"
                value={targetPortId}
                onChange={(e) => setTargetPortId(e.target.value)}
                disabled={targetPorts.length === 0}
                data-testid="wiring-target-port"
              >
                <option value="">{t('wiring.selectPlaceholder')}</option>
                {targetPorts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.labelCa} ({p.role === 'dc_power' ? 'CC' : 'RF'})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="wire-link-type">{t('wiring.linkType')}</label>
              <select
                id="wire-link-type"
                value={linkType}
                onChange={(e) => setLinkType(e.target.value as LinkType)}
                data-testid="wiring-link-type"
              >
                <option value="coax_rg6">{t('wiring.linkTypes.coax_rg6')}</option>
                <option value="bridge_z">{t('wiring.linkTypes.bridge_z')}</option>
                <option value="direct_f">{t('wiring.linkTypes.direct_f')}</option>
                <option value="dc_power">{t('wiring.linkTypes.dc_power')}</option>
              </select>
            </div>

            {(linkType === 'coax_rg6' || linkType === 'bridge_z') && (
              <div className="form-field">
                <label htmlFor="wire-cable-model">{t('wiring.cableModel')}</label>
                <select
                  id="wire-cable-model"
                  value={catalogModelId}
                  onChange={(e) => setCatalogModelId(e.target.value)}
                  data-testid="wiring-cable-model"
                >
                  {(linkType === 'coax_rg6' ? coaxModels : bridgeModels).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.reference} — {m.nameCa}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {linkType === 'coax_rg6' && (
              <div className="form-field form-field-narrow">
                <label htmlFor="wire-length">{t('wiring.lengthMeters')}</label>
                <input
                  id="wire-length"
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={lengthMeters}
                  onChange={(e) => setLengthMeters(Number(e.target.value) || 1)}
                  data-testid="wiring-length"
                />
              </div>
            )}

            <div className="wiring-submit-cell">
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!sourceNode || !sourcePort || !targetNode || !targetPort}
                data-testid="btn-create-link"
              >
                {t('actions.connectLink')}
              </button>
            </div>
          </form>

          {previewValidation && (
            <div
              className={`compat-preview ${previewValidation.valid ? 'compat-ok' : 'compat-err'}`}
              aria-live="polite"
              data-testid="wiring-compat-status"
            >
              {previewValidation.valid
                ? `✓ ${t('wiring.compatiblePreview')}`
                : `✕ ${t('wiring.incompatiblePrefix')}: ${previewValidation.messageCa ?? ''}`}
            </div>
          )}

          {simulation.wiringErrors.length > 0 && (
            <div className="wiring-diagnostics-box">
              <strong>{t('wiring.wiringErrorsTitle')}:</strong>
              <ul>
                {simulation.wiringErrors.map((err) => (
                  <li key={err.id} className={err.severity === 'error' ? 'text-error' : 'text-warn'}>
                    {err.messageCa}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.links.length > 0 && (
            <details className="links-list-details">
              <summary>
                {t('wiring.existingLinksTitle')} ({project.links.length})
              </summary>
              <ul className="links-compact-list">
                {project.links.map((l) => (
                  <li key={l.id}>
                    <span>
                      <code>{l.id}</code>: {l.sourceNodeId}:{l.sourcePortId} → {l.targetNodeId}:
                      {l.targetPortId} ({t(`wiring.linkTypes.${l.linkType}`)}
                      {l.lengthMeters !== undefined ? ` · ${l.lengthMeters} m` : ''})
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost-danger btn-xs"
                      onClick={() => removeLink(l.id)}
                      data-testid={`btn-remove-link-${l.id}`}
                    >
                      {t('actions.removeLink')}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
};
