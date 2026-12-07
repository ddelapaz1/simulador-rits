import React, { useEffect, useMemo, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { CATALOG_BY_ID } from '../catalog';
import type { CatalogEquipmentModel } from '../contracts';
import { useProjectStore } from '../state/useProjectStore';
import { CatalogPanel } from './CatalogPanel';
import { DatasheetModal } from './DatasheetModal';
import { InspectorPanel } from './InspectorPanel';
import { RitsCanvas } from './RitsCanvas';
import { WiringAssistant } from './WiringAssistant';

export interface Workspace2DProps {
  mode: 'build' | 'wire';
  onRequestWireMode: () => void;
}

export const Workspace2D: React.FC<Workspace2DProps> = ({ mode, onRequestWireMode }) => {
  const { t } = useTranslation();
  const { state, addEquipment } = useProjectStore();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [datasheetModel, setDatasheetModel] = useState<CatalogEquipmentModel | null>(null);
  const [wiringExpanded, setWiringExpanded] = useState<boolean>(mode === 'wire');
  const [preferredLinkModel, setPreferredLinkModel] = useState<CatalogEquipmentModel | null>(null);
  const [wiringErrorBanner, setWiringErrorBanner] = useState<string | null>(null);
  const [mountErrorBanner, setMountErrorBanner] = useState<string | null>(null);
  const [pendingWiringSource, setPendingWiringSource] = useState<{
    nodeId: string;
    portId: string;
  } | null>(null);

  useEffect(() => {
    setWiringExpanded(mode === 'wire');
  }, [mode]);

  // Clear selection if node/edge was deleted via undo/reset
  useEffect(() => {
    if (selectedNodeId && !state.project.nodes.some((n) => n.id === selectedNodeId)) {
      setSelectedNodeId(null);
    }
    if (selectedEdgeId && !state.project.links.some((l) => l.id === selectedEdgeId)) {
      setSelectedEdgeId(null);
    }
  }, [state.project.nodes, state.project.links, selectedNodeId, selectedEdgeId]);

  const selectedCatalogModel = useMemo(() => {
    if (!selectedNodeId) return null;
    const node = state.project.nodes.find((n) => n.id === selectedNodeId);
    return node ? (CATALOG_BY_ID[node.modelId] ?? null) : null;
  }, [selectedNodeId, state.project.nodes]);

  const usedModelIds = useMemo(() => {
    const ids = new Set<string>();
    for (const n of state.project.nodes) ids.add(n.modelId);
    for (const l of state.project.links) if (l.catalogModelId) ids.add(l.catalogModelId);
    return [...ids];
  }, [state.project.nodes, state.project.links]);

  const handleSelectLinkComponent = (model: CatalogEquipmentModel) => {
    setPreferredLinkModel(model);
    setWiringExpanded(true);
    onRequestWireMode();
  };

  return (
    <section
      className="workspace-3col"
      aria-label={mode === 'build' ? t('steps.step2') : t('steps.step3')}
      data-testid={mode === 'build' ? 'step-2-page' : 'step-3-page'}
    >
      <CatalogPanel
        onAddEquipment={(modelId) => {
          const result = addEquipment(modelId);
          setMountErrorBanner(result.ok ? null : (result.errorMessage ?? null));
        }}
        onSelectLinkComponent={handleSelectLinkComponent}
        onOpenDatasheet={(model) => setDatasheetModel(model)}
        selectedModel={selectedCatalogModel}
        usedModelIds={usedModelIds}
      />

      <div className="workspace-center">
        <div className="workspace-mode-strip">
          <span>
            {mode === 'build' ? t('workspace.modeBuildBanner') : t('workspace.modeWireBanner')}
          </span>
          <div className="workspace-status-chips">
            <span className="pill-neutral">
              {t('workspace.equipmentCount')}: <strong>{state.project.nodes.length}</strong>
            </span>
            {state.simulation.equipmentDiagnostics.length > 0 && (
              <span className="pill-warn">
                {t('workspace.diagnosticsCount')}:{' '}
                <strong>{state.simulation.equipmentDiagnostics.length}</strong>
              </span>
            )}
          </div>
        </div>

        {mountErrorBanner && (
          <div className="banner banner-error mount-error-banner" role="alert" data-testid="mount-error-banner">
            <span>{mountErrorBanner}</span>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => setMountErrorBanner(null)}
            >
              {t('app.dismiss')}
            </button>
          </div>
        )}

        <ReactFlowProvider>
          <RitsCanvas
            selectedNodeId={selectedNodeId}
            selectedEdgeId={selectedEdgeId}
            onSelectNode={setSelectedNodeId}
            onSelectEdge={setSelectedEdgeId}
            pendingWiringSource={pendingWiringSource}
            preferredLinkModel={preferredLinkModel}
            onSetWiringErrorBanner={setWiringErrorBanner}
            onAddEquipmentResult={(result) =>
              setMountErrorBanner(result.ok ? null : (result.errorMessage ?? null))
            }
          />
        </ReactFlowProvider>

        <WiringAssistant
          expanded={wiringExpanded}
          onToggleExpanded={() => setWiringExpanded((prev) => !prev)}
          preferredLinkModel={preferredLinkModel}
          wiringErrorBanner={wiringErrorBanner}
          onSetWiringErrorBanner={setWiringErrorBanner}
          onPendingSourceChange={setPendingWiringSource}
        />
      </div>

      <InspectorPanel
        selectedNodeId={selectedNodeId}
        selectedEdgeId={selectedEdgeId}
        onSelectNode={setSelectedNodeId}
        onSelectEdge={setSelectedEdgeId}
        onOpenDatasheet={(model) => setDatasheetModel(model)}
      />

      <DatasheetModal model={datasheetModel} onClose={() => setDatasheetModel(null)} />
    </section>
  );
};
