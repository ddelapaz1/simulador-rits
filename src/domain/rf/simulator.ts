import {
  channelCenterFreqMhz,
  type CatalogEquipmentModel,
  type ChannelSample,
  type EquipmentDiagnostic,
  type FaultSpec,
  type LinkValidationResult,
  type MeasurementPointResult,
  type OutletEstimateResult,
  type OverloadFlag,
  type PlacedLink,
  type PlacedNode,
  type PortSpec,
  type PracticeScenario,
  type ProgrammableFilterConfig,
  type ProjectDocument,
  type PsuLoadSummary,
  type SignalTraceStep,
  type SimulationResult,
  type WiringDiagnostic,
} from '../../contracts';
import { resolveScenarioMuxes } from '../seed/studentVariant';
import { fieldStrengthToTerminalDbuv, getAntennaGainAtFreq } from './antennas';
import { computeCoaxLossDb } from './coax';
import { getInternalRfPortEdges, validateLink } from './linkValidator';
import { aggregatePowerDbuv } from './rounding';
import { getMountProblem } from '../rack/rackLayout';
import { isSplitterSubtype } from '../../catalog/classify';
import type { ServiceBand } from '../../contracts';

export interface SimulateHeadendParams {
  project: ProjectDocument;
  scenario: PracticeScenario;
  catalogMap: Record<string, CatalogEquipmentModel>;
}

const DEFAULT_INPUT_LOOP_LOSS_DB = 1.5;
const DEFAULT_OUTPUT_THROUGH_LOSS_DB = 1.5;
const DEFAULT_FAULTY_CONNECTOR_LOSS_DB = 12.0;
const DEFAULT_FAULTY_Z_BRIDGE_LOSS_DB = 18.0;
const DEFAULT_LTE_REJECTION_DB = 30.0;

function pKey(nodeId: string, portId: string): string {
  return `${nodeId}:${portId}`;
}

function uniqueFlags(flags: OverloadFlag[]): OverloadFlag[] {
  return Array.from(new Set(flags));
}

function cloneSample(sample: ChannelSample): ChannelSample {
  return {
    ...sample,
    overloadFlags: [...sample.overloadFlags],
    trace: sample.trace.map((step) => ({ ...step })),
  };
}

function appendTrace(
  sample: ChannelSample,
  step: Omit<SignalTraceStep, 'levelAfterDbuv'>,
  newLevel: number | null,
): ChannelSample {
  const next = cloneSample(sample);
  next.levelDbuv = newLevel;
  if (newLevel !== null) {
    next.trace.push({
      ...step,
      levelAfterDbuv: newLevel,
    });
  }
  return next;
}

function mapValidationErrorToWiringCode(
  errorCode: LinkValidationResult['errorCode'],
): WiringDiagnostic['code'] {
  switch (errorCode) {
    case 'rf_dc_cross':
      return 'rf_dc_cross';
    case 'port_occupied':
      return 'port_occupied';
    case 'rf_loop':
      return 'rf_loop';
    case 'not_adjacent':
      return 'not_mounted';
    default:
      return 'incompatible_connector_or_z';
  }
}

function getLinkFaults(
  link: PlacedLink,
  faults: FaultSpec[],
): { cutFault?: FaultSpec; lossFaults: FaultSpec[] } {
  let cutFault: FaultSpec | undefined;
  const lossFaults: FaultSpec[] = [];

  for (const fault of faults) {
    const matchesLink = fault.targetLinkId === link.id;
    const matchesSourcePort =
      fault.targetNodeId === link.sourceNodeId &&
      (fault.targetPortId === undefined || fault.targetPortId === link.sourcePortId);
    const matchesTargetPort =
      fault.targetNodeId === link.targetNodeId &&
      (fault.targetPortId === undefined || fault.targetPortId === link.targetPortId);

    if (fault.type === 'cut_cable' && (matchesLink || (fault.targetPortId && (matchesSourcePort || matchesTargetPort)))) {
      cutFault = fault;
    } else if (
      fault.type === 'faulty_connector' &&
      (matchesLink ||
        (fault.targetPortId ? matchesSourcePort || matchesTargetPort : false))
    ) {
      lossFaults.push(fault);
    } else if (
      fault.type === 'faulty_z_bridge' &&
      link.linkType === 'bridge_z' &&
      (matchesLink || matchesSourcePort || matchesTargetPort)
    ) {
      lossFaults.push(fault);
    }
  }

  return { cutFault, lossFaults };
}

function isDidacticField(model: CatalogEquipmentModel, field: string): boolean {
  return model.unknownFields.some((u) => u.field === field);
}

function getEffectiveChannel(node: PlacedNode, faults: FaultSpec[]): number | undefined {
  const altered = faults.find((f) => f.type === 'altered_config' && f.targetNodeId === node.id);
  return altered?.forcedChannel ?? node.settings.channel;
}

function getEffectiveGain(
  node: PlacedNode,
  model: CatalogEquipmentModel,
  faults: FaultSpec[],
): { gainDb: number; isAltered: boolean } {
  const altered = faults.find((f) => f.type === 'altered_config' && f.targetNodeId === node.id);
  if (altered?.forcedGainDb !== undefined) {
    return { gainDb: altered.forcedGainDb, isAltered: true };
  }
  if (node.settings.gainDb !== undefined) {
    return { gainDb: node.settings.gainDb, isAltered: false };
  }
  const nominal = model.rfSpecs.nominalGainDb ?? 0;
  if (node.settings.attenuationDb !== undefined) {
    return { gainDb: nominal - node.settings.attenuationDb, isAltered: false };
  }
  return { gainDb: nominal, isAltered: false };
}

function sortSamples(samples: ChannelSample[]): ChannelSample[] {
  return [...samples].sort((a, b) => a.channel - b.channel || a.muxId.localeCompare(b.muxId));
}

function computeAggregate(samples: ChannelSample[]): number | null {
  const levels = samples
    .map((s) => s.levelDbuv)
    .filter((lvl): lvl is number => lvl !== null && Number.isFinite(lvl));
  return aggregatePowerDbuv(levels);
}

function mergeSamplesAtCombiner(
  samples: ChannelSample[],
  node: PlacedNode,
  model: CatalogEquipmentModel,
  equipmentDiagnostics: EquipmentDiagnostic[],
  emittedCollisions: Set<string>,
): ChannelSample[] {
  const byChannel = new Map<number, ChannelSample[]>();
  for (const s of samples) {
    const bucket = byChannel.get(s.channel);
    if (bucket) bucket.push(s);
    else byChannel.set(s.channel, [s]);
  }

  const merged: ChannelSample[] = [];
  for (const [channel, bucket] of byChannel.entries()) {
    const active = bucket.filter((s) => s.levelDbuv !== null);
    if (active.length === 0) {
      // Keep one representative absent sample if any
      merged.push(cloneSample(bucket[0]));
      continue;
    }
    if (active.length === 1) {
      merged.push(cloneSample(active[0]));
      continue;
    }

    // Multiple active signals on the same channel collide
    const key = `${node.id}:${channel}`;
    if (!emittedCollisions.has(key)) {
      emittedCollisions.add(key);
      equipmentDiagnostics.push({
        nodeId: node.id,
        modelId: model.id,
        code: 'channel_collision',
        severity: 'error',
        channel,
        messageCa: `Col·lisió al canal ${channel} en ${model.nameCa}: dos senyals actius coincideixen al mateix canal.`,
      });
    }

    const combinedLevel = aggregatePowerDbuv(active.map((s) => s.levelDbuv as number));
    const combinedFlags = uniqueFlags([
      ...active.flatMap((s) => s.overloadFlags),
      'channel_collision',
    ]);
    const base = cloneSample(active[0]);
    base.reliable = false;
    base.overloadFlags = combinedFlags;
    base.levelDbuv = combinedLevel;
    base.trace.push({
      stageNodeId: node.id,
      stageLabel: `Col·lisió C${channel} (${model.reference})`,
      deltaDb: 0,
      levelAfterDbuv: combinedLevel ?? 0,
      note: 'Dos senyals actius sumats al mateix canal (no fiable)',
    });
    merged.push(base);
  }

  return sortSamples(merged);
}

function getPortKind(
  port: PortSpec,
  model: CatalogEquipmentModel,
): MeasurementPointResult['kind'] {
  if (model.family === 'antenna' && port.direction === 'out') {
    return 'antenna_out';
  }
  if (
    model.family === 'passive' &&
    (model.subtype === 'attenuator_fixed' || model.subtype === 'attenuator_variable')
  ) {
    if (port.direction === 'in') return 'before_attenuator';
    if (port.direction === 'out') return 'after_attenuator';
  }
  if (
    (model.family === 'distribution_exit' || model.subtype === 'rits_output') &&
    port.direction === 'in'
  ) {
    return 'headend_output';
  }
  return 'equipment_port';
}

/**
 * Pure deterministic RF simulator for RITS ICT headends.
 * Propagates mux levels from antennas through links, monocanals, broadband/programmable
 * amplifiers, and passives to RITS distribution output and user outlets.
 */
export function simulateHeadend({
  project,
  scenario,
  catalogMap,
}: SimulateHeadendParams): SimulationResult {
  const effectiveSeed = project.effectiveSeed || scenario.baseSeed;
  const resolvedMuxes = resolveScenarioMuxes(scenario, effectiveSeed);
  const faults = project.activeFaults ?? [];

  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const wiringErrors: WiringDiagnostic[] = [];
  const equipmentDiagnostics: EquipmentDiagnostic[] = [];
  const measurementPoints: Record<string, MeasurementPointResult> = {};

  // 1. Validate all links sequentially to detect invalid wiring and break RF cycles safely
  const validLinks: PlacedLink[] = [];
  for (const link of project.links) {
    const validation = validateLink({
      candidate: link,
      nodes: project.nodes,
      existingLinks: validLinks,
      catalogMap,
    });
    if (!validation.valid) {
      wiringErrors.push({
        id: `wire-${link.id}`,
        severity: 'error',
        code: mapValidationErrorToWiringCode(validation.errorCode),
        nodeId: link.sourceNodeId,
        portId: link.sourcePortId,
        linkId: link.id,
        messageCa: validation.messageCa ?? 'Connexió invàlida.',
      });
    } else {
      validLinks.push(link);
    }
  }

  // 1b. Muntatge mecànic obligatori en bastidor (mòduls de capçalera i fonts T12)
  for (const node of project.nodes) {
    const problem = getMountProblem(node, project.nodes, catalogMap);
    if (problem) {
      wiringErrors.push({
        id: `mount-${node.id}`,
        severity: 'error',
        code: 'not_mounted',
        nodeId: node.id,
        messageCa: problem,
      });
    }
  }

  // 2. Check missing essential nodes & unused 75 Ω terminations
  // Només compten les antenes de TDT (UHF): FM, DAB i parabòliques no reben els múltiplexos.
  const antennaNodes = project.nodes.filter(
    (n) =>
      catalogMap[n.modelId]?.family === 'antenna' && !catalogMap[n.modelId]?.rfSpecs.serviceBand,
  );
  if (antennaNodes.length === 0) {
    wiringErrors.push({
      id: 'wire-missing-antenna',
      severity: 'error',
      code: 'missing_antenna',
      messageCa: "Falta una antena receptora UHF al muntatge.",
    });
  }

  const ritsOutputNodes = project.nodes.filter((n) => {
    const m = catalogMap[n.modelId];
    return m?.family === 'distribution_exit' || m?.subtype === 'rits_output';
  });
  if (ritsOutputNodes.length === 0) {
    wiringErrors.push({
      id: 'wire-missing-rits-output',
      severity: 'error',
      code: 'missing_rits_output',
      messageCa: 'Falta el punt de sortida cap a la xarxa de distribució RITS.',
    });
  }

  // Banda de l'antena incompatible amb la del mòdul o port al qual es connecta directament
  for (const link of validLinks) {
    const src = nodeMap.get(link.sourceNodeId);
    const dst = nodeMap.get(link.targetNodeId);
    const srcModel = src ? catalogMap[src.modelId] : undefined;
    const dstModel = dst ? catalogMap[dst.modelId] : undefined;
    if (!srcModel || !dstModel) continue;
    const [antModel, modModel, modNode, modPortId] =
      srcModel.family === 'antenna'
        ? [srcModel, dstModel, dst, link.targetPortId]
        : dstModel.family === 'antenna'
          ? [dstModel, srcModel, src, link.sourcePortId]
          : [undefined, undefined, undefined, undefined];
    if (!antModel || !modModel || !modNode || !modPortId) continue;
    if (modModel.family === 'monocanal') {
      if (!serviceBandsOverlap(antModel.rfSpecs.serviceBand, modModel.rfSpecs.serviceBand)) {
        wiringErrors.push({
          id: `wire-band-${link.id}`,
          severity: 'warning',
          code: 'band_mismatch',
          linkId: link.id,
          nodeId: modNode.id,
          messageCa: `L'antena ${antModel.reference} (${serviceBandLabel(antModel.rfSpecs.serviceBand)}) està connectada a ${modModel.nameCa} (${serviceBandLabel(modModel.rfSpecs.serviceBand)}): les bandes no coincideixen i el mòdul no rebrà senyal útil.`,
        });
      }
      continue;
    }
    if (
      modModel.family === 'broadband' ||
      modModel.family === 'programmable' ||
      modModel.subtype === 'mixer_matv_sat'
    ) {
      const expected = expectedPortServiceBandLabel(modModel, modPortId);
      if (expected && !isAntennaCompatibleWithPort(antModel.rfSpecs.serviceBand, modModel, modPortId)) {
        wiringErrors.push({
          id: `wire-band-${link.id}`,
          severity: 'warning',
          code: 'band_mismatch',
          linkId: link.id,
          nodeId: modNode.id,
          portId: modPortId,
          messageCa: `L'antena ${antModel.reference} (${serviceBandLabel(antModel.rfSpecs.serviceBand)}) està connectada al port "${modPortId}" de ${modModel.nameCa} (${expected}): les bandes no coincideixen i l'entrada no deixarà passar aquest senyal.`,
        });
      }
    }
  }

  const connectedPortKeys = new Set<string>();
  for (const link of validLinks) {
    connectedPortKeys.add(pKey(link.sourceNodeId, link.sourcePortId));
    connectedPortKeys.add(pKey(link.targetNodeId, link.targetPortId));
  }

  for (const node of project.nodes) {
    const model = catalogMap[node.modelId];
    if (!model) continue;
    for (const port of model.ports) {
      if (port.requires75OhmTerminationWhenUnused && !connectedPortKeys.has(pKey(node.id, port.id))) {
        wiringErrors.push({
          id: `wire-unterm-${node.id}-${port.id}`,
          severity: 'warning',
          code: 'unterminated_75ohm',
          nodeId: node.id,
          portId: port.id,
          messageCa: `Port "${port.labelCa}" sense càrrega terminal de 75 Ω en ${model.nameCa}.`,
        });
      }
    }
  }

  // 3. DC power supply analysis
  // L'alimentació es propaga sense sentit (pont de mòdul a mòdul) des de cada font,
  // sense travessar altres fonts. Un equip abastat per dues fonts indica fonts en paral·lel.
  const psuNodes = project.nodes.filter(
    (n) => catalogMap[n.modelId]?.subtype === 'power_supply',
  );
  const psuNodeIds = new Set(psuNodes.map((n) => n.id));

  const dcLinks = validLinks.filter((l) => l.linkType === 'dc_power');
  const poweredNodeIds = new Set<string>();
  const psuOverloadedNodeIds = new Set<string>();
  const nodeFailedByPsuFault = new Set<string>();
  const powerSummary: PsuLoadSummary[] = [];
  const feedingPsusByNode = new Map<string, string[]>();

  for (const psuNode of psuNodes) {
    const psuModel = catalogMap[psuNode.modelId];
    if (!psuModel) continue;

    const failedByFault = faults.some(
      (f) => f.type === 'failed_psu' && f.targetNodeId === psuNode.id,
    );
    const maxOutputCurrentMa = psuModel.powerSpecs?.maxOutputCurrentMa ?? 0;

    // BFS (no dirigit) pels enllaços CC no tallats des de la font
    const fedSet = new Set<string>();
    const queue: string[] = [psuNode.id];
    const visitedDc = new Set<string>([psuNode.id]);

    while (queue.length > 0) {
      const currentId = queue.shift() as string;
      for (const dcLink of dcLinks) {
        let otherId: string | null = null;
        if (dcLink.sourceNodeId === currentId) otherId = dcLink.targetNodeId;
        else if (dcLink.targetNodeId === currentId) otherId = dcLink.sourceNodeId;
        if (!otherId || visitedDc.has(otherId)) continue;
        const { cutFault } = getLinkFaults(dcLink, faults);
        if (cutFault) continue;
        visitedDc.add(otherId);
        if (psuNodeIds.has(otherId)) {
          const list = feedingPsusByNode.get(otherId) ?? [];
          feedingPsusByNode.set(otherId, [...list, psuNode.id]);
          continue;
        }
        fedSet.add(otherId);
        const list = feedingPsusByNode.get(otherId) ?? [];
        feedingPsusByNode.set(otherId, [...list, psuNode.id]);
        queue.push(otherId);
      }
    }

    const fedNodeIds = Array.from(fedSet);
    let totalLoadMa = 0;
    for (const targetId of fedNodeIds) {
      const targetNode = nodeMap.get(targetId);
      const targetModel = targetNode ? catalogMap[targetNode.modelId] : undefined;
      totalLoadMa += targetModel?.powerSpecs?.currentConsumptionMa ?? 0;
    }

    const overloaded = maxOutputCurrentMa > 0 && totalLoadMa > maxOutputCurrentMa;
    powerSummary.push({
      psuNodeId: psuNode.id,
      psuModelId: psuModel.id,
      maxOutputCurrentMa,
      totalLoadMa,
      overloaded,
      failedByFault,
      fedNodeIds,
    });

    if (overloaded) {
      equipmentDiagnostics.push({
        nodeId: psuNode.id,
        modelId: psuModel.id,
        code: 'psu_overcurrent',
        severity: 'error',
        measuredValue: totalLoadMa,
        limitValue: maxOutputCurrentMa,
        messageCa: `Sobrecàrrega de corrent a ${psuModel.nameCa}: la suma de consums de la cadena (${totalLoadMa} mA) supera el màxim de la font (${maxOutputCurrentMa} mA). Cal repartir els mòduls i afegir una segona font.`,
      });
    }

    for (const targetId of fedNodeIds) {
      if (failedByFault) {
        nodeFailedByPsuFault.add(targetId);
      } else {
        poweredNodeIds.add(targetId);
        if (overloaded) {
          psuOverloadedNodeIds.add(targetId);
        }
      }
    }
  }

  // Fonts connectades entre si (directament o a través de la cadena de mòduls)
  const parallelReported = new Set<string>();
  for (const [nodeId, psuIds] of feedingPsusByNode) {
    const unique = Array.from(new Set(psuIds));
    if (unique.length < 2) continue;
    const key = [...unique].sort().join('|');
    if (parallelReported.has(key)) continue;
    parallelReported.add(key);
    wiringErrors.push({
      id: `psu-parallel-${key}`,
      severity: 'error',
      code: 'psu_parallel',
      nodeId,
      messageCa: `Fonts d'alimentació en paral·lel (${unique.join(', ')}): cada font ha d'alimentar el seu propi grup de mòduls; cal obrir la cadena d'alimentació entre els dos grups.`,
    });
  }

  const unpoweredNodeIds = new Set<string>();
  for (const node of project.nodes) {
    const model = catalogMap[node.modelId];
    if (!model) continue;
    const needsExternalPsu =
      model.powerSpecs?.requiresExternalPsu === true ||
      ((model.powerSpecs?.currentConsumptionMa ?? 0) > 0 &&
        model.family !== 'accessory_power' &&
        model.family !== 'interconnect' &&
        model.family !== 'passive' &&
        model.family !== 'antenna' &&
        model.family !== 'distribution_exit');
    if (needsExternalPsu && !poweredNodeIds.has(node.id)) {
      unpoweredNodeIds.add(node.id);
      equipmentDiagnostics.push({
        nodeId: node.id,
        modelId: model.id,
        code: 'unpowered',
        severity: 'error',
        messageCa: nodeFailedByPsuFault.has(node.id)
          ? `${model.nameCa} sense alimentació per avaria a la font (+24 Vcc).`
          : `${model.nameCa} no està connectat a cap font d'alimentació activa (+24 Vcc).`,
      });
    }
  }

  // 4. Settings validity checks
  for (const node of project.nodes) {
    const model = catalogMap[node.modelId];
    if (!model) continue;

    if (model.family === 'monocanal') {
      const ch = getEffectiveChannel(node, faults);
      const [minCh, maxCh] = model.rfSpecs.channelsSupported ?? [21, 48];
      if (!model.rfSpecs.serviceBand && (ch === undefined || ch < minCh || ch > maxCh)) {
        equipmentDiagnostics.push({
          nodeId: node.id,
          modelId: model.id,
          code: 'invalid_setting',
          severity: 'warning',
          channel: ch,
          messageCa: `Canal seleccionat fora de rang (${minCh}–${maxCh}) a ${model.nameCa}.`,
        });
      }
      const { gainDb } = getEffectiveGain(node, model, faults);
      if (model.rfSpecs.gainRegulationRangeDb) {
        const [minG, maxG] = model.rfSpecs.gainRegulationRangeDb;
        if (gainDb < minG || gainDb > maxG) {
          equipmentDiagnostics.push({
            nodeId: node.id,
            modelId: model.id,
            code: 'invalid_setting',
            severity: 'warning',
            measuredValue: gainDb,
            limitValue: gainDb < minG ? minG : maxG,
            messageCa: `Guany ${gainDb} dB fora del marge de regulació (${minG}–${maxG} dB) a ${model.nameCa}.`,
          });
        }
      }
    } else if (model.family === 'broadband' || model.family === 'programmable') {
      if (
        model.family === 'programmable' &&
        node.settings.targetOutputDbuv !== undefined &&
        model.rfSpecs.targetOutputRangeDbuv
      ) {
        const [minOut, maxOut] = model.rfSpecs.targetOutputRangeDbuv;
        if (node.settings.targetOutputDbuv < minOut || node.settings.targetOutputDbuv > maxOut) {
          equipmentDiagnostics.push({
            nodeId: node.id,
            modelId: model.id,
            code: 'invalid_setting',
            severity: 'warning',
            measuredValue: node.settings.targetOutputDbuv,
            limitValue: node.settings.targetOutputDbuv < minOut ? minOut : maxOut,
            messageCa: `Nivell programat ${node.settings.targetOutputDbuv} dBµV fora del marge (${minOut}–${maxOut} dBµV) a ${model.nameCa}.`,
          });
        }
      } else {
        const { gainDb } = getEffectiveGain(node, model, faults);
        if (model.rfSpecs.gainRegulationRangeDb) {
          const [minG, maxG] = model.rfSpecs.gainRegulationRangeDb;
          if (gainDb < minG || gainDb > maxG) {
            equipmentDiagnostics.push({
              nodeId: node.id,
              modelId: model.id,
              code: 'invalid_setting',
              severity: 'warning',
              measuredValue: gainDb,
              limitValue: gainDb < minG ? minG : maxG,
              messageCa: `Guany ${gainDb} dB fora del marge de regulació (${minG}–${maxG} dB) a ${model.nameCa}.`,
            });
          }
        }
      }
    } else if (model.family === 'passive' && model.subtype === 'attenuator_variable') {
      const attDb = node.settings.attenuationDb ?? model.rfSpecs.variableAttenuationRangeDb?.[0] ?? 0;
      if (model.rfSpecs.variableAttenuationRangeDb) {
        const [minA, maxA] = model.rfSpecs.variableAttenuationRangeDb;
        if (attDb < minA || attDb > maxA) {
          equipmentDiagnostics.push({
            nodeId: node.id,
            modelId: model.id,
            code: 'invalid_setting',
            severity: 'warning',
            measuredValue: attDb,
            limitValue: attDb < minA ? minA : maxA,
            messageCa: `Atenuació ${attDb} dB fora del marge (${minA}–${maxA} dB) a ${model.nameCa}.`,
          });
        }
      }
    }
  }

  // 5. Build RF port DAG and topological order
  const rfLinks = validLinks.filter((l) => {
    if (l.linkType === 'dc_power') return false;
    const srcModel = catalogMap[nodeMap.get(l.sourceNodeId)?.modelId ?? ''];
    const dstModel = catalogMap[nodeMap.get(l.targetNodeId)?.modelId ?? ''];
    return srcModel?.subtype !== 'load_75ohm' && dstModel?.subtype !== 'load_75ohm';
  });

  const allPortKeys = new Set<string>();
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  const registerPort = (key: string) => {
    if (!allPortKeys.has(key)) {
      allPortKeys.add(key);
      adj.set(key, []);
      inDegree.set(key, 0);
    }
  };
  const addDagEdge = (from: string, to: string) => {
    registerPort(from);
    registerPort(to);
    adj.get(from)!.push(to);
    inDegree.set(to, (inDegree.get(to) ?? 0) + 1);
  };

  for (const node of project.nodes) {
    const model = catalogMap[node.modelId];
    if (!model || model.subtype === 'load_75ohm') continue;
    for (const port of model.ports) {
      if (port.role === 'rf') {
        registerPort(pKey(node.id, port.id));
      }
    }
    for (const [fromPort, toPort] of getInternalRfPortEdges(model)) {
      addDagEdge(pKey(node.id, fromPort), pKey(node.id, toPort));
    }
  }

  const outgoingLinksByPort = new Map<string, PlacedLink[]>();
  const connectedRfPortKeys = new Set<string>();
  for (const link of rfLinks) {
    const from = pKey(link.sourceNodeId, link.sourcePortId);
    const to = pKey(link.targetNodeId, link.targetPortId);
    connectedRfPortKeys.add(from);
    connectedRfPortKeys.add(to);
    addDagEdge(from, to);
    const list = outgoingLinksByPort.get(from);
    if (list) list.push(link);
    else outgoingLinksByPort.set(from, [link]);
  }

  const topoQueue: string[] = [];
  for (const [key, deg] of inDegree.entries()) {
    if (deg === 0) topoQueue.push(key);
  }
  const topoOrder: string[] = [];
  while (topoQueue.length > 0) {
    const current = topoQueue.shift() as string;
    topoOrder.push(current);
    for (const next of adj.get(current) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) topoQueue.push(next);
    }
  }

  // Signal buffers per port key
  const portBuffer = new Map<string, ChannelSample[]>();
  const pushToPort = (key: string, samples: ChannelSample[]) => {
    if (samples.length === 0) return;
    const existing = portBuffer.get(key);
    if (existing) existing.push(...samples.map(cloneSample));
    else portBuffer.set(key, samples.map(cloneSample));
  };

  const emittedCollisions = new Set<string>();
  const recordMeasurementPoint = (
    node: PlacedNode,
    port: PortSpec,
    model: CatalogEquipmentModel,
    samples: ChannelSample[],
  ) => {
    const key = pKey(node.id, port.id);
    const kind = getPortKind(port, model);
    const sorted = sortSamples(samples);
    measurementPoints[key] = {
      pointId: key,
      nodeId: node.id,
      portId: port.id,
      kind,
      labelCa: `${node.settings.label ?? model.nameCa} · ${port.labelCa}`,
      channels: sorted,
      aggregatePowerDbuv: computeAggregate(sorted),
    };
  };

  // Helper: propagate along outgoing RF links from a port
  const forwardOutgoingLinks = (fromKey: string, samples: ChannelSample[]) => {
    const links = outgoingLinksByPort.get(fromKey) ?? [];
    for (const link of links) {
      const { cutFault, lossFaults } = getLinkFaults(link, faults);
      const linkModel = link.catalogModelId ? catalogMap[link.catalogModelId] : undefined;
      const toKey = pKey(link.targetNodeId, link.targetPortId);

      if (cutFault) {
        const cutSamples = samples.map((s) => ({
          ...cloneSample(s),
          levelDbuv: null,
          reliable: false,
          absentReason: cutFault.descriptionCa ?? 'Cable tallat / circuit obert',
          overloadFlags: uniqueFlags([...s.overloadFlags, 'fault_affected']),
        }));
        pushToPort(toKey, cutSamples);
        continue;
      }

      const forwarded: ChannelSample[] = [];
      for (const s of samples) {
        if (s.levelDbuv === null) {
          forwarded.push(cloneSample(s));
          continue;
        }
        let current = cloneSample(s);

        // Link baseline loss (coax RG-6 or bridge Z)
        if (link.linkType === 'coax_rg6') {
          const { lossDb, isDidacticEstimate } = computeCoaxLossDb(
            linkModel,
            current.frequencyMhz,
            link.lengthMeters ?? 0,
          );
          if (lossDb > 0) {
            current = appendTrace(
              current,
              {
                stageNodeId: link.id,
                stageLabel: `Cable coaxial RG-6 (${link.lengthMeters ?? 0} m)`,
                deltaDb: -lossDb,
                isDidacticEstimate: isDidacticEstimate || undefined,
              },
              (current.levelDbuv as number) - lossDb,
            );
          }
        } else if (link.linkType === 'bridge_z') {
          const bridgeLoss = linkModel?.rfSpecs.bridgeInsertionLossDb ?? 0;
          if (bridgeLoss > 0) {
            current = appendTrace(
              current,
              {
                stageNodeId: link.id,
                stageLabel: `Pont Z (${linkModel?.reference ?? 'Z'})`,
                deltaDb: -bridgeLoss,
              },
              (current.levelDbuv as number) - bridgeLoss,
            );
          }
        }

        // Faulty connector or faulty Z-bridge attenuation
        for (const fault of lossFaults) {
          const extraLoss =
            fault.extraLossDb ??
            (fault.type === 'faulty_z_bridge'
              ? DEFAULT_FAULTY_Z_BRIDGE_LOSS_DB
              : DEFAULT_FAULTY_CONNECTOR_LOSS_DB);
          current.overloadFlags = uniqueFlags([...current.overloadFlags, 'fault_affected']);
          current = appendTrace(
            current,
            {
              stageNodeId: link.id,
              stageLabel:
                fault.type === 'faulty_z_bridge'
                  ? 'Avaria: pont Z defectuós'
                  : 'Avaria: connector defectuós',
              deltaDb: -extraLoss,
              note: fault.descriptionCa,
            },
            (current.levelDbuv as number) - extraLoss,
          );
        }

        forwarded.push(current);
      }

      pushToPort(toKey, forwarded);
    }
  };

  const secondCableSamples = new Map<string, ChannelSample[]>();
  let headendOutputPointId: string | null = null;
  let headendOutputSamples: ChannelSample[] = [];
  let headendOutputConnected = false;
  const headendOutputLinksReachable = new Set<string>();

  // Track which mux channels attempted amplification inside monocanals so absent reasons are clear
  const channelFailureReasons = new Map<number, { reason: string; flags: OverloadFlag[] }>();

  // Track digital filters automatically created by CAG in programmable headends
  const programmableFiltersByNode = new Map<string, Omit<ProgrammableFilterConfig, 'filterIndex'>[]>();

  // 6. Execute topological traversal
  for (const key of topoOrder) {
    const colonIdx = key.indexOf(':');
    const nodeId = key.slice(0, colonIdx);
    const portId = key.slice(colonIdx + 1);
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const model = catalogMap[node.modelId];
    if (!model) continue;
    const port = model.ports.find((p) => p.id === portId);
    if (!port) continue;

    // A) Antenna output generation
    if (model.family === 'antenna' && port.direction === 'out') {
      const antSamples: ChannelSample[] = [];
      const failedModule = faults.find(
        (f) => f.type === 'failed_module' && f.targetNodeId === node.id,
      );
      const portFaults = faults.filter(
        (f) =>
          f.type === 'faulty_connector' &&
          f.targetNodeId === node.id &&
          (f.targetPortId === undefined || f.targetPortId === port.id),
      );

      // Les antenes de FM, DAB i satèl·lit no capten els múltiplexos TDT de la pràctica.
      const tdtMuxes = model.rfSpecs.serviceBand ? [] : resolvedMuxes;
      for (const mux of tdtMuxes) {
        const freqMhz = channelCenterFreqMhz(mux.channel);
        const placedGainDbi = getAntennaGainAtFreq(model, freqMhz);
        const hasAntennaGainSpec =
          model.rfSpecs.gainDbi !== undefined ||
          (model.rfSpecs.gainByChannelMhz?.length ?? 0) > 0;

        let level: number | null = null;
        if (mux.fieldStrengthDbuvm !== undefined) {
          level = fieldStrengthToTerminalDbuv(mux.fieldStrengthDbuvm, placedGainDbi, freqMhz);
        } else if (mux.baseLevelDbuv !== undefined) {
          const gainDelta = hasAntennaGainSpec
            ? placedGainDbi - scenario.referenceAntennaGainDbi
            : 0;
          level = mux.baseLevelDbuv + gainDelta;
        }

        if (failedModule) {
          antSamples.push({
            muxId: mux.muxId,
            channel: mux.channel,
            frequencyMhz: freqMhz,
            nature: mux.nature,
            levelDbuv: null,
            reliable: false,
            absentReason: failedModule.descriptionCa ?? 'Antena avariada',
            overloadFlags: ['fault_affected'],
            trace: [],
          });
          continue;
        }

        if (level === null) continue;

        let sample: ChannelSample = {
          muxId: mux.muxId,
          channel: mux.channel,
          frequencyMhz: freqMhz,
          nature: mux.nature,
          levelDbuv: level,
          reliable: true,
          overloadFlags: [],
          trace: [
            {
              stageNodeId: node.id,
              stageLabel: `${model.nameCa} (C${mux.channel}, ${freqMhz} MHz)`,
              deltaDb: level,
              levelAfterDbuv: level,
            },
          ],
        };

        // Built-in LTE rejection on antenna if signal is above cutoff
        if (
          mux.nature === 'LTE-SYNTHETIC' &&
          model.rfSpecs.lteRejectionMhz !== undefined &&
          freqMhz > model.rfSpecs.lteRejectionMhz
        ) {
          const rej = model.rfSpecs.adjacentRejectionDb ?? DEFAULT_LTE_REJECTION_DB;
          sample = appendTrace(
            sample,
            {
              stageNodeId: node.id,
              stageLabel: `Rebuig LTE integrat (${model.reference})`,
              deltaDb: -rej,
            },
            (sample.levelDbuv as number) - rej,
          );
        }

        for (const pf of portFaults) {
          const extra = pf.extraLossDb ?? DEFAULT_FAULTY_CONNECTOR_LOSS_DB;
          sample.overloadFlags = uniqueFlags([...sample.overloadFlags, 'fault_affected']);
          sample = appendTrace(
            sample,
            {
              stageNodeId: node.id,
              stageLabel: 'Avaria: connector defectuós en antena',
              deltaDb: -extra,
              note: pf.descriptionCa,
            },
            (sample.levelDbuv as number) - extra,
          );
        }

        antSamples.push(sample);
      }

      if (connectedPortKeys.has(key) || antSamples.length > 0) {
        recordMeasurementPoint(node, port, model, antSamples);
      }
      forwardOutgoingLinks(key, antSamples);
      continue;
    }

    // B) Monocanal UHF
    if (model.family === 'monocanal') {
      const rawBuffer = portBuffer.get(key) ?? [];
      const incomingMerged = mergeSamplesAtCombiner(
        rawBuffer,
        node,
        model,
        equipmentDiagnostics,
        emittedCollisions,
      );

      if (connectedPortKeys.has(key) || incomingMerged.length > 0) {
        recordMeasurementPoint(node, port, model, incomingMerged);
      }

      if (portId === 'rf_in_a') {
        const failedFault = faults.find(
          (f) => f.type === 'failed_module' && f.targetNodeId === node.id,
        );
        const isUnpowered = unpoweredNodeIds.has(node.id);
        const isPsuOverloaded = psuOverloadedNodeIds.has(node.id);
        const isPsuFailed = nodeFailedByPsuFault.has(node.id);

        // 1. Passive input Z-bus loop-through (rf_in_a -> rf_in_b)
        const loopLoss = model.rfSpecs.inputLoopLossDb ?? DEFAULT_INPUT_LOOP_LOSS_DB;
        const loopDidactic =
          model.rfSpecs.inputLoopLossDb === undefined ||
          isDidacticField(model, 'inputLoopLossDb');
        const loopedSamples = incomingMerged.map((s) => {
          if (s.levelDbuv === null) return cloneSample(s);
          return appendTrace(
            s,
            {
              stageNodeId: node.id,
              stageLabel: `Pas Z entrada (${model.reference})`,
              deltaDb: -loopLoss,
              isDidacticEstimate: loopDidactic || undefined,
            },
            s.levelDbuv - loopLoss,
          );
        });
        pushToPort(pKey(node.id, 'rf_in_b'), loopedSamples);

        // 2. Selective amplification branch (rf_in_a -> amp -> rf_out_b)
        // Els mòduls FM/DAB, banda III i FI no seleccionen cap canal TDT.
        const targetCh = model.rfSpecs.serviceBand ? undefined : getEffectiveChannel(node, faults);
        const { gainDb, isAltered } = getEffectiveGain(node, model, faults);

        if (targetCh !== undefined) {
          const matched = incomingMerged.find((s) => s.channel === targetCh);
          if (failedFault) {
            channelFailureReasons.set(targetCh, {
              reason: failedFault.descriptionCa ?? `Mòdul monocanal ${model.reference} avariat`,
              flags: ['fault_affected'],
            });
          } else if (isUnpowered) {
            channelFailureReasons.set(targetCh, {
              reason: isPsuFailed
                ? `Font d'alimentació avariada (+24 Vcc)`
                : `Mòdul ${model.reference} sense alimentació (+24 Vcc)`,
              flags: isPsuFailed ? ['unpowered', 'fault_affected'] : ['unpowered'],
            });
          } else if (matched && matched.levelDbuv !== null) {
            let ampSample = cloneSample(matched);
            const inLevel = matched.levelDbuv;

            // Check max input level
            if (model.rfSpecs.maxInputDbuv !== undefined && inLevel > model.rfSpecs.maxInputDbuv) {
              const didacticIn = isDidacticField(model, 'maxInputDbuv');
              ampSample.reliable = false;
              ampSample.overloadFlags = uniqueFlags([...ampSample.overloadFlags, 'input_overload']);
              equipmentDiagnostics.push({
                nodeId: node.id,
                modelId: model.id,
                code: 'input_overload',
                severity: 'error',
                channel: targetCh,
                measuredValue: inLevel,
                limitValue: model.rfSpecs.maxInputDbuv,
                isDidacticLimit: didacticIn || undefined,
                messageCa: `Sobrecàrrega d'entrada a ${model.nameCa} (C${targetCh}): ${inLevel.toFixed(1)} > ${model.rfSpecs.maxInputDbuv.toFixed(1)} dBµV.`,
              });
            }

            if (isPsuOverloaded) {
              ampSample.reliable = false;
              ampSample.overloadFlags = uniqueFlags([...ampSample.overloadFlags, 'psu_overcurrent']);
            }
            if (isAltered) {
              ampSample.overloadFlags = uniqueFlags([...ampSample.overloadFlags, 'fault_affected']);
            }

            const outLevel = inLevel + gainDb;
            ampSample = appendTrace(
              ampSample,
              {
                stageNodeId: node.id,
                stageLabel: `Amplificació C${targetCh} (${model.reference})`,
                deltaDb: gainDb,
                note: isAltered ? 'Avaria: configuració alterada' : undefined,
              },
              outLevel,
            );

            // Check max output level
            if (model.rfSpecs.maxOutputDbuv !== undefined && outLevel > model.rfSpecs.maxOutputDbuv) {
              const didacticOut = isDidacticField(model, 'maxOutputDbuv');
              ampSample.reliable = false;
              ampSample.overloadFlags = uniqueFlags([
                ...ampSample.overloadFlags,
                'output_overload',
              ]);
              equipmentDiagnostics.push({
                nodeId: node.id,
                modelId: model.id,
                code: 'output_overload',
                severity: 'error',
                channel: targetCh,
                measuredValue: outLevel,
                limitValue: model.rfSpecs.maxOutputDbuv,
                isDidacticLimit: didacticOut || undefined,
                messageCa: `Sobrecàrrega de sortida a ${model.nameCa} (C${targetCh}): ${outLevel.toFixed(1)} > ${model.rfSpecs.maxOutputDbuv.toFixed(1)} dBµV.`,
              });
            }

            pushToPort(pKey(node.id, 'rf_out_b'), [ampSample]);
          } else if (matched && matched.levelDbuv === null) {
            channelFailureReasons.set(targetCh, {
              reason: matched.absentReason ?? 'Senyal absent a l’entrada del monocanal',
              flags: matched.overloadFlags,
            });
          }
        }
      } else if (portId === 'rf_out_a') {
        // Output Z-bus through loss (rf_out_a -> rf_out_b)
        const outThroughLoss = model.rfSpecs.outputThroughLossDb ?? DEFAULT_OUTPUT_THROUGH_LOSS_DB;
        const throughDidactic =
          model.rfSpecs.outputThroughLossDb === undefined ||
          isDidacticField(model, 'outputThroughLossDb');
        const passedSamples = incomingMerged.map((s) => {
          if (s.levelDbuv === null) return cloneSample(s);
          return appendTrace(
            s,
            {
              stageNodeId: node.id,
              stageLabel: `Pas Z sortida (${model.reference})`,
              deltaDb: -outThroughLoss,
              isDidacticEstimate: throughDidactic || undefined,
            },
            s.levelDbuv - outThroughLoss,
          );
        });
        pushToPort(pKey(node.id, 'rf_out_b'), passedSamples);
      } else if (portId === 'rf_in_b' || portId === 'rf_out_b') {
        forwardOutgoingLinks(key, incomingMerged);
      }
      continue;
    }

    // C) Broadband or programmable amplifier
    if (model.family === 'broadband' || model.family === 'programmable') {
      const rawBuffer = portBuffer.get(key) ?? [];
      const incomingMerged = mergeSamplesAtCombiner(
        rawBuffer,
        node,
        model,
        equipmentDiagnostics,
        emittedCollisions,
      );
      if (connectedPortKeys.has(key) || incomingMerged.length > 0) {
        recordMeasurementPoint(node, port, model, incomingMerged);
      }

      if (port.direction === 'in') {
        const failedFault = faults.find(
          (f) => f.type === 'failed_module' && f.targetNodeId === node.id,
        );
        const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');

        // Amplificador extern de FI satèl·lit (p. ex. Televés 5363): només deixa passar
        // passivament la banda terrestre MATV per `rf_in_terr` (−1,5 dB); l'etapa activa de FI
        // opera a 950–2150 MHz i no amplifica senyals UHF TDT.
        if (model.rfSpecs.serviceBand === 'SAT_FI') {
          if (port.id === 'rf_in_terr') {
            const passiveLoss = model.rfSpecs.insertionLossDb ?? 1.5;
            const passedSamples: ChannelSample[] = incomingMerged.map((s) => {
              if (failedFault) {
                return {
                  ...cloneSample(s),
                  levelDbuv: null,
                  reliable: false,
                  absentReason: failedFault.descriptionCa ?? `Equip ${model.reference} avariat`,
                  overloadFlags: uniqueFlags([...s.overloadFlags, 'fault_affected']),
                };
              }
              if (s.levelDbuv === null) return cloneSample(s);
              return appendTrace(
                s,
                {
                  stageNodeId: node.id,
                  stageLabel: `Pas MATV passiu (${model.reference})`,
                  deltaDb: -passiveLoss,
                },
                s.levelDbuv - passiveLoss,
              );
            });
            for (const outPort of outPorts) {
              pushToPort(pKey(node.id, outPort.id), passedSamples);
            }
          }
          continue;
        }

        // Entrades dedicades de banda no UHF (FM, VHF/DAB, SAT FI) no injecten senyals TDT UHF.
        if (port.id === 'rf_in_fm' || port.id === 'rf_in_vhf' || port.id.startsWith('rf_in_sat')) {
          continue;
        }

        const isUnpowered = unpoweredNodeIds.has(node.id);
        const isPsuOverloaded = psuOverloadedNodeIds.has(node.id);
        const isPsuFailed = nodeFailedByPsuFault.has(node.id);
        const { gainDb, isAltered } = getEffectiveGain(node, model, faults);
        const targetOutputDbuv =
          model.family === 'programmable' && !isAltered
            ? node.settings.targetOutputDbuv
            : undefined;

        const [fMin, fMax] = model.rfSpecs.freqRangeMhz;
        const activeInRange = incomingMerged.filter(
          (s) => s.levelDbuv !== null && s.frequencyMhz >= fMin && s.frequencyMhz <= fMax,
        );
        const channelCount = activeInRange.length;

        let effectiveMaxOut = model.rfSpecs.maxOutputDbuv;
        let isDidacticBackoff = isDidacticField(model, 'maxOutputDbuv');
        if (effectiveMaxOut !== undefined && channelCount >= 2) {
          effectiveMaxOut = effectiveMaxOut - 7.5 * Math.log10(channelCount - 1);
          if (model.rfSpecs.multichannelBackoffFormula !== 'datasheet_table') {
            isDidacticBackoff = true;
          }
        }

        const outSamples: ChannelSample[] = [];
        for (const s of incomingMerged) {
          if (failedFault) {
            outSamples.push({
              ...cloneSample(s),
              levelDbuv: null,
              reliable: false,
              absentReason: failedFault.descriptionCa ?? `Amplificador ${model.reference} avariat`,
              overloadFlags: uniqueFlags([...s.overloadFlags, 'fault_affected']),
            });
            continue;
          }
          if (isUnpowered) {
            outSamples.push({
              ...cloneSample(s),
              levelDbuv: null,
              reliable: false,
              absentReason: isPsuFailed
                ? `Font d'alimentació avariada`
                : `Equip ${model.reference} sense alimentació`,
              overloadFlags: uniqueFlags([
                ...s.overloadFlags,
                'unpowered',
                ...(isPsuFailed ? (['fault_affected'] as OverloadFlag[]) : []),
              ]),
            });
            continue;
          }
          if (s.levelDbuv === null) {
            outSamples.push(cloneSample(s));
            continue;
          }

          let outSample = cloneSample(s);
          const inLevel = s.levelDbuv;

          if (model.rfSpecs.maxInputDbuv !== undefined && inLevel > model.rfSpecs.maxInputDbuv) {
            outSample.reliable = false;
            outSample.overloadFlags = uniqueFlags([...outSample.overloadFlags, 'input_overload']);
            equipmentDiagnostics.push({
              nodeId: node.id,
              modelId: model.id,
              code: 'input_overload',
              severity: 'error',
              channel: s.channel,
              measuredValue: inLevel,
              limitValue: model.rfSpecs.maxInputDbuv,
              isDidacticLimit: isDidacticField(model, 'maxInputDbuv') || undefined,
              messageCa: `Sobrecàrrega d'entrada a ${model.nameCa} (C${s.channel}): ${inLevel.toFixed(1)} > ${model.rfSpecs.maxInputDbuv.toFixed(1)} dBµV.`,
            });
          }

          if (isPsuOverloaded) {
            outSample.reliable = false;
            outSample.overloadFlags = uniqueFlags([...outSample.overloadFlags, 'psu_overcurrent']);
          }
          if (isAltered) {
            outSample.overloadFlags = uniqueFlags([...outSample.overloadFlags, 'fault_affected']);
          }

          let effectiveChannelGain = gainDb;
          let stageLabel =
            model.family === 'programmable'
              ? `Central programable (${model.reference})`
              : `Amplificació banda ampla (${model.reference})`;
          if (targetOutputDbuv !== undefined) {
            const maxGain = model.rfSpecs.nominalGainDb ?? 60;
            const minGain = Math.min(0, model.rfSpecs.gainRegulationRangeDb?.[0] ?? 0);
            const rawNeededGain = targetOutputDbuv - inLevel;
            effectiveChannelGain = Math.min(maxGain, Math.max(minGain, rawNeededGain));
            stageLabel = `Central programable CAG (${model.reference})`;

            if (s.nature !== 'LTE-SYNTHETIC') {
              const clamped: ProgrammableFilterConfig['clamped'] =
                rawNeededGain > maxGain
                  ? 'max_gain'
                  : rawNeededGain < minGain
                    ? 'min_gain'
                    : 'none';
              const list = programmableFiltersByNode.get(node.id) ?? [];
              list.push({
                nodeId: node.id,
                inputPortId: port.id,
                muxId: s.muxId,
                channel: s.channel,
                frequencyMhz: s.frequencyMhz,
                inputLevelDbuv: inLevel,
                gainDb: effectiveChannelGain,
                outputLevelDbuv: inLevel + effectiveChannelGain,
                targetOutputDbuv,
                clamped,
              });
              programmableFiltersByNode.set(node.id, list);
            }
          }
          if (
            s.nature === 'LTE-SYNTHETIC' &&
            model.rfSpecs.lteRejectionMhz !== undefined &&
            s.frequencyMhz > model.rfSpecs.lteRejectionMhz
          ) {
            effectiveChannelGain -= model.rfSpecs.adjacentRejectionDb ?? DEFAULT_LTE_REJECTION_DB;
          }

          const outLevel = inLevel + effectiveChannelGain;
          outSample = appendTrace(
            outSample,
            {
              stageNodeId: node.id,
              stageLabel,
              deltaDb: effectiveChannelGain,
              note: isAltered ? 'Avaria: configuració alterada' : undefined,
            },
            outLevel,
          );

          if (effectiveMaxOut !== undefined && outLevel > effectiveMaxOut) {
            outSample.reliable = false;
            outSample.overloadFlags = uniqueFlags([...outSample.overloadFlags, 'output_overload']);
            equipmentDiagnostics.push({
              nodeId: node.id,
              modelId: model.id,
              code: 'output_overload',
              severity: 'error',
              channel: s.channel,
              measuredValue: outLevel,
              limitValue: effectiveMaxOut,
              isDidacticLimit: isDidacticBackoff || undefined,
              messageCa: `Sobrecàrrega de sortida a ${model.nameCa} (C${s.channel}, N=${channelCount}): ${outLevel.toFixed(1)} > ${effectiveMaxOut.toFixed(1)} dBµV.`,
            });
          }

          outSamples.push(outSample);
        }

        for (const outPort of outPorts) {
          pushToPort(pKey(node.id, outPort.id), outSamples);
        }
      } else if (port.direction === 'out') {
        forwardOutgoingLinks(key, incomingMerged);
      }
      continue;
    }

    // D) Passive components (attenuators, 2/3/4-way splitters, MATV+SAT mixers, LTE filters)
    if (model.family === 'passive' && model.subtype !== 'load_75ohm') {
      const rawBuffer = portBuffer.get(key) ?? [];
      const incomingMerged = mergeSamplesAtCombiner(
        rawBuffer,
        node,
        model,
        equipmentDiagnostics,
        emittedCollisions,
      );
      if (connectedPortKeys.has(key) || incomingMerged.length > 0) {
        recordMeasurementPoint(node, port, model, incomingMerged);
      }

      if (port.direction === 'in') {
        if (model.subtype === 'mixer_matv_sat' && port.id !== 'rf_in_terr') {
          // Les entrades SAT 1 / SAT 2 del mesclador rebutgen la banda terrestre (>28–30 dB).
          continue;
        }
        const failedFault = faults.find(
          (f) => f.type === 'failed_module' && f.targetNodeId === node.id,
        );
        const alteredFault = faults.find(
          (f) => f.type === 'altered_config' && f.targetNodeId === node.id,
        );
        const outPorts = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out');

        for (const outPort of outPorts) {
          const outSamples: ChannelSample[] = [];
          for (const s of incomingMerged) {
            if (failedFault) {
              outSamples.push({
                ...cloneSample(s),
                levelDbuv: null,
                reliable: false,
                absentReason: failedFault.descriptionCa ?? `Element passiu ${model.reference} avariat`,
                overloadFlags: uniqueFlags([...s.overloadFlags, 'fault_affected']),
              });
              continue;
            }
            if (s.levelDbuv === null) {
              outSamples.push(cloneSample(s));
              continue;
            }

            let lossDb = 0;
            let stageLabel = model.nameCa;
            if (model.subtype === 'attenuator_fixed') {
              lossDb = alteredFault?.extraLossDb ?? model.rfSpecs.fixedAttenuationDb ?? 0;
              stageLabel = `Atenuador fix (${model.reference})`;
            } else if (model.subtype === 'attenuator_variable') {
              lossDb =
                alteredFault?.extraLossDb ??
                node.settings.attenuationDb ??
                model.rfSpecs.variableAttenuationRangeDb?.[0] ??
                0;
              stageLabel = `Atenuador regulable (${model.reference})`;
            } else if (isSplitterSubtype(model.subtype)) {
              const outputs = model.ports.filter((p) => p.role === 'rf' && p.direction === 'out').length;
              lossDb =
                model.rfSpecs.portLossDb?.[outPort.id] ??
                model.rfSpecs.splitterTapLossDb ??
                model.rfSpecs.insertionLossDb ??
                4.0;
              stageLabel = `Repartidor ${outputs}D (${model.reference})`;
            } else if (model.subtype === 'mixer_matv_sat') {
              const satInputs = model.ports.filter((p) => p.id.startsWith('rf_in_sat')).length;
              lossDb =
                model.rfSpecs.portLossDb?.[outPort.id] ??
                model.rfSpecs.splitterTapLossDb ??
                model.rfSpecs.insertionLossDb ??
                5.5;
              stageLabel = `Mesclador MATV+${satInputs > 1 ? `${satInputs}×` : ''}SAT (${model.reference})`;
            } else if (model.subtype === 'filter_lte') {
              const cutoff = model.rfSpecs.lteRejectionMhz ?? 694;
              if (s.frequencyMhz > cutoff) {
                lossDb = model.rfSpecs.adjacentRejectionDb ?? DEFAULT_LTE_REJECTION_DB;
                stageLabel = `Rebuig filtre LTE (${model.reference})`;
              } else {
                lossDb = model.rfSpecs.insertionLossDb ?? 1.0;
                stageLabel = `Pas filtre LTE (${model.reference})`;
              }
            } else {
              lossDb = model.rfSpecs.insertionLossDb ?? 0;
            }

            const next = cloneSample(s);
            if (alteredFault) {
              next.overloadFlags = uniqueFlags([...next.overloadFlags, 'fault_affected']);
            }
            outSamples.push(
              appendTrace(
                next,
                {
                  stageNodeId: node.id,
                  stageLabel,
                  deltaDb: -lossDb,
                  note: alteredFault ? 'Avaria: configuració alterada' : undefined,
                },
                (next.levelDbuv as number) - lossDb,
              ),
            );
          }
          pushToPort(pKey(node.id, outPort.id), outSamples);
        }
      } else if (port.direction === 'out') {
        forwardOutgoingLinks(key, incomingMerged);
      }
      continue;
    }

    // E) RITS distribution output
    if ((model.family === 'distribution_exit' || model.subtype === 'rits_output') && port.direction === 'in') {
      headendOutputLinksReachable.add(key);
      const rawBuffer = portBuffer.get(key) ?? [];
      const merged = mergeSamplesAtCombiner(
        rawBuffer,
        node,
        model,
        equipmentDiagnostics,
        emittedCollisions,
      );

      // Ensure all resolved scenario muxes are represented at headend output
      const byMux = new Map(merged.map((s) => [s.muxId, s]));
      const byChannel = new Map(merged.map((s) => [s.channel, s]));

      const completeSamples: ChannelSample[] = [];
      for (const mux of resolvedMuxes) {
        const present = byMux.get(mux.muxId) ?? byChannel.get(mux.channel);
        if (present) {
          completeSamples.push(present);
        } else {
          const failure = channelFailureReasons.get(mux.channel);
          completeSamples.push({
            muxId: mux.muxId,
            channel: mux.channel,
            frequencyMhz: channelCenterFreqMhz(mux.channel),
            nature: mux.nature,
            levelDbuv: null,
            reliable: false,
            absentReason: failure?.reason ?? 'Sense senyal al canal en sortida RITS',
            overloadFlags: failure?.flags ?? [],
            trace: [],
          });
        }
      }

      // Include any extra unexpected channels present
      for (const s of merged) {
        if (!resolvedMuxes.some((m) => m.muxId === s.muxId || m.channel === s.channel)) {
          completeSamples.push(s);
        }
      }

      const sortedHeadend = sortSamples(completeSamples);
      recordMeasurementPoint(node, port, model, sortedHeadend);
      // El cable 1 (rf_in) és la referència de sortida de capçalera; si només arriba el cable 2,
      // s'evita marcar un fals camí interromput sense deixar de requerir el segon cable.
      const isPortConnected = connectedRfPortKeys.has(key);
      if (
        (port.id === 'rf_in' && isPortConnected) ||
        (!headendOutputConnected && isPortConnected) ||
        !headendOutputPointId
      ) {
        headendOutputPointId = key;
        headendOutputSamples = sortedHeadend;
        if (isPortConnected) headendOutputConnected = true;
      }
      if (port.id === 'rf_in_2') secondCableSamples.set(node.id, sortedHeadend);
    }
  }

  // 7a. Dos cables a la xarxa de distribució (RD 346/2011, annex I: distribució per duplicat)
  for (const rits of ritsOutputNodes) {
    const ritsModel = catalogMap[rits.modelId];
    if (!ritsModel?.ports.some((p) => p.id === 'rf_in_2')) continue;
    const has = (portId: string) =>
      rfLinks.some(
        (l) =>
          (l.targetNodeId === rits.id && l.targetPortId === portId) ||
          (l.sourceNodeId === rits.id && l.sourcePortId === portId),
      );
    if (has('rf_in') !== has('rf_in_2')) {
      const missing = has('rf_in') ? 2 : 1;
      wiringErrors.push({
        id: `wire-second-cable-${rits.id}`,
        severity: 'error',
        code: 'missing_second_cable',
        nodeId: rits.id,
        portId: missing === 2 ? 'rf_in_2' : 'rf_in',
        messageCa: `Falta el cable ${missing} cap a la xarxa de distribució: l'ICT exigeix dos cables coaxials (cable 1 amb MATV + SAT1 i cable 2 amb MATV + SAT2; RD 346/2011, annex I). Fes servir un repartidor a la sortida de la capçalera.`,
      });
    } else if (has('rf_in_2')) {
      const second = secondCableSamples.get(rits.id) ?? [];
      const firstPresent = headendOutputSamples.filter((s) => s.levelDbuv !== null).length;
      const secondPresent = second.filter((s) => s.levelDbuv !== null).length;
      if (firstPresent > 0 && secondPresent < firstPresent) {
        wiringErrors.push({
          id: `wire-second-cable-matv-${rits.id}`,
          severity: 'warning',
          code: 'missing_second_cable',
          nodeId: rits.id,
          portId: 'rf_in_2',
          messageCa: 'El cable 2 no porta tots els canals de MATV que porta el cable 1: tots dos cables han de distribuir la TDT.',
        });
      }
    }
  }

  // 7. Check disconnected path to RITS output if antenna and RITS output exist
  if (antennaNodes.length > 0 && ritsOutputNodes.length > 0) {
    const anyActiveOrFaultedPath = headendOutputSamples.some(
      (s) => s.levelDbuv !== null || s.overloadFlags.length > 0,
    );
    const hasConnectedInput = ritsOutputNodes.some((rits) =>
      rfLinks.some((l) => l.targetNodeId === rits.id),
    );
    if (!hasConnectedInput || !anyActiveOrFaultedPath) {
      // Only emit disconnected_path if there isn't a known unpowered/failed_module/cut_cable explanation
      const hasKnownEquipmentCause =
        unpoweredNodeIds.size > 0 ||
        faults.some((f) => f.type === 'cut_cable' || f.type === 'failed_module' || f.type === 'failed_psu');
      if (!hasConnectedInput || !hasKnownEquipmentCause) {
        wiringErrors.push({
          id: 'wire-disconnected-path',
          severity: 'error',
          code: 'disconnected_path',
          nodeId: ritsOutputNodes[0].id,
          portId: 'rf_in',
          messageCa: "El camí de senyal entre l'antena i la sortida RITS està interromput.",
        });
      }
    }
  }

  // 8. Compute outlet estimates when scenario defines outletLossProfiles
  const outletEstimates: OutletEstimateResult[] = [];
  if (scenario.outletLossProfiles && scenario.outletLossProfiles.length > 0 && headendOutputPointId) {
    for (const profile of scenario.outletLossProfiles) {
      const outletChannels: ChannelSample[] = headendOutputSamples.map((s) => {
        if (s.levelDbuv === null) {
          return cloneSample(s);
        }
        const t = Math.max(0, Math.min(1, (s.frequencyMhz - 470) / (694 - 470)));
        const networkLossDb =
          profile.lossAt470MhzDb + t * (profile.lossAt694MhzDb - profile.lossAt470MhzDb);
        return appendTrace(
          s,
          {
            stageNodeId: profile.outletId,
            stageLabel: `Xarxa distribució (${profile.labelCa})`,
            deltaDb: -networkLossDb,
          },
          s.levelDbuv - networkLossDb,
        );
      });

      const sortedOutlet = sortSamples(outletChannels);
      outletEstimates.push({
        outletId: profile.outletId,
        labelCa: profile.labelCa,
        channels: sortedOutlet,
      });

      const outletPointId = `outlet:${profile.outletId}`;
      measurementPoints[outletPointId] = {
        pointId: outletPointId,
        kind: 'outlet_estimate',
        labelCa: `Presa: ${profile.labelCa}`,
        channels: sortedOutlet,
        aggregatePowerDbuv: computeAggregate(sortedOutlet),
      };
    }
  }

  const programmableFilters: Record<string, ProgrammableFilterConfig[]> = {};
  for (const [nodeId, rawFilters] of programmableFiltersByNode.entries()) {
    const sorted = [...rawFilters].sort(
      (a, b) =>
        a.channel - b.channel ||
        a.inputPortId.localeCompare(b.inputPortId) ||
        a.muxId.localeCompare(b.muxId),
    );
    programmableFilters[nodeId] = sorted.map((f, idx) => ({
      ...f,
      filterIndex: idx + 1,
    }));
  }

  const hasProgrammableFilters = Object.keys(programmableFilters).length > 0;

  return {
    effectiveSeed,
    measurementPoints,
    wiringErrors,
    equipmentDiagnostics,
    powerSummary,
    outletEstimates,
    headendOutputPointId,
    ...(hasProgrammableFilters ? { programmableFilters } : {}),
  };
}

const SERVICE_BAND_LABELS: Record<string, string> = {
  UHF: 'UHF TDT',
  FM: 'FM 88–108 MHz',
  FM_DAB: 'FM + DAB',
  BIII_DAB: 'DAB / banda III',
  SAT_FI: 'FI satèl·lit 950–2150 MHz',
};

function serviceBandLabel(band: ServiceBand | undefined): string {
  return SERVICE_BAND_LABELS[band ?? 'UHF'];
}

/** Bandes cobertes per cada tipus (UHF = TDT). */
const BAND_PARTS: Record<string, string[]> = {
  UHF: ['UHF'],
  FM: ['FM'],
  FM_DAB: ['FM', 'DAB'],
  BIII_DAB: ['DAB'],
  SAT_FI: ['SAT'],
};

export function serviceBandsOverlap(a: ServiceBand | undefined, b: ServiceBand | undefined): boolean {
  const pa = BAND_PARTS[a ?? 'UHF'];
  const pb = BAND_PARTS[b ?? 'UHF'];
  return pa.some((x) => pb.includes(x));
}

function isAntennaCompatibleWithPort(
  antBand: ServiceBand | undefined,
  targetModel: CatalogEquipmentModel,
  targetPortId: string,
): boolean {
  if (targetPortId === 'rf_in_sat' || targetPortId === 'rf_in_sat1' || targetPortId === 'rf_in_sat2') {
    return antBand === 'SAT_FI';
  }
  if (targetPortId === 'rf_in_fm') {
    return antBand === 'FM' || antBand === 'FM_DAB';
  }
  if (targetPortId === 'rf_in_vhf') {
    return (
      antBand === 'BIII_DAB' ||
      antBand === 'FM_DAB' ||
      (antBand === 'FM' && targetModel.id === 'alcad-ca-360')
    );
  }
  if (targetPortId === 'rf_in_terr') {
    return antBand !== 'SAT_FI';
  }
  if (targetPortId.startsWith('rf_in_uhf') || targetPortId === 'rf_in') {
    if (antBand === undefined) return true;
    if (
      targetModel.id === 'televes-532201' ||
      targetModel.id === 'televes-532202' ||
      targetModel.id === 'alcad-cad-824'
    ) {
      return antBand === 'BIII_DAB' || antBand === 'FM_DAB';
    }
    return false;
  }
  return true;
}

function expectedPortServiceBandLabel(
  targetModel: CatalogEquipmentModel,
  targetPortId: string,
): string | null {
  if (targetPortId === 'rf_in_sat' || targetPortId === 'rf_in_sat1' || targetPortId === 'rf_in_sat2') {
    return SERVICE_BAND_LABELS.SAT_FI;
  }
  if (targetPortId === 'rf_in_fm') return SERVICE_BAND_LABELS.FM;
  if (targetPortId === 'rf_in_vhf') {
    return targetModel.id === 'alcad-ca-360' ? 'FM / DAB banda III' : SERVICE_BAND_LABELS.BIII_DAB;
  }
  if (targetPortId === 'rf_in_terr') return 'Terrestre MATV (UHF / VHF / FM)';
  if (targetPortId.startsWith('rf_in_uhf') || targetPortId === 'rf_in') {
    return targetModel.id === 'televes-532201' ||
      targetModel.id === 'televes-532202' ||
      targetModel.id === 'alcad-cad-824'
      ? 'VHF / UHF TDT'
      : SERVICE_BAND_LABELS.UHF;
  }
  return null;
}
