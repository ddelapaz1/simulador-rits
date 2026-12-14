import { isSplitterSubtype } from '../../catalog/classify';
import type {
  CatalogEquipmentModel,
  EvaluatedRule,
  FaultSpec,
  PlacedLink,
  PlacedNode,
  PracticeScenario,
  ProjectDocument,
  SimulationResult,
} from '../../contracts';
import { validateLink } from '../rf/linkValidator';

export type AuxServiceBand = 'FM' | 'DAB' | 'SAT_FI';

interface ServiceToken {
  band: AuxServiceBand;
  sourceAntennaId: string;
  amplified: boolean;
}

const BAND_CENTER_FREQ_MHZ: Record<AuxServiceBand, number> = {
  FM: 98,
  DAB: 200,
  SAT_FI: 1550,
};

function portKey(nodeId: string, portId: string): string {
  return `${nodeId}:${portId}`;
}

function tokenKey(t: ServiceToken): string {
  return `${t.band}|${t.sourceAntennaId}|${t.amplified ? '1' : '0'}`;
}

function isLinkCut(link: PlacedLink, faults: FaultSpec[]): boolean {
  return faults.some(
    (f) =>
      f.type === 'cut_cable' &&
      (f.targetLinkId === link.id ||
        (f.targetPortId !== undefined &&
          ((f.targetNodeId === link.sourceNodeId && f.targetPortId === link.sourcePortId) ||
            (f.targetNodeId === link.targetNodeId && f.targetPortId === link.targetPortId)))),
  );
}

function isNodeFailed(nodeId: string, faults: FaultSpec[]): boolean {
  return faults.some((f) => f.type === 'failed_module' && f.targetNodeId === nodeId);
}

function modelPassesFreq(model: CatalogEquipmentModel, band: AuxServiceBand): boolean {
  const [fMin, fMax] = model.rfSpecs.freqRangeMhz;
  const f = BAND_CENTER_FREQ_MHZ[band];
  return f >= fMin && f <= fMax;
}

function getInternalTransitions(
  model: CatalogEquipmentModel,
  inPortId: string,
  token: ServiceToken,
  isUnpowered: boolean,
): Array<{ outPortId: string; token: ServiceToken }> {
  const outPorts = model.ports.filter(
    (p) => p.role === 'rf' && (p.direction === 'out' || p.direction === 'loop_out'),
  );
  const regularOutIds = model.ports
    .filter((p) => p.role === 'rf' && p.direction === 'out')
    .map((p) => p.id);

  // 1. Monocanal & T12 band modules (509812, 509012, 508312, 508012, SZB, DID)
  if (model.family === 'monocanal') {
    const res: Array<{ outPortId: string; token: ServiceToken }> = [];
    if (inPortId === 'rf_in_a') {
      // Passive Z-input loop-through
      if (model.ports.some((p) => p.id === 'rf_in_b')) {
        res.push({ outPortId: 'rf_in_b', token });
      }
      // Active selective/band amplification to rf_out_b
      if (!isUnpowered && model.ports.some((p) => p.id === 'rf_out_b')) {
        const sb = model.rfSpecs.serviceBand;
        const amplifies =
          (sb === 'FM_DAB' && (token.band === 'FM' || token.band === 'DAB')) ||
          (sb === 'BIII_DAB' && token.band === 'DAB') ||
          (sb === 'SAT_FI' && token.band === 'SAT_FI');
        if (amplifies) {
          res.push({ outPortId: 'rf_out_b', token: { ...token, amplified: true } });
        }
      }
    } else if (inPortId === 'rf_out_a') {
      // Passive Z-output automezcla through
      if (model.ports.some((p) => p.id === 'rf_out_b')) {
        res.push({ outPortId: 'rf_out_b', token });
      }
    }
    return res;
  }

  // 2. External SAT FI amplifier with passive MATV pass-through (e.g. Televés 5363)
  if (model.family === 'broadband' && model.rfSpecs.serviceBand === 'SAT_FI') {
    if (inPortId === 'rf_in_terr' && (token.band === 'FM' || token.band === 'DAB')) {
      return regularOutIds.map((outPortId) => ({ outPortId, token }));
    }
    if (inPortId === 'rf_in_sat' && token.band === 'SAT_FI' && !isUnpowered) {
      return regularOutIds.map((outPortId) => ({
        outPortId,
        token: { ...token, amplified: true },
      }));
    }
    return [];
  }

  // 3. Multiband broadband & programmable headends
  if (model.family === 'broadband' || model.family === 'programmable') {
    if (inPortId === 'rf_in_sat2') {
      // Ikusi 2850 ONE SAT: SAT2 input is passive (−1.5 dB) routed to rf_out_2 only
      if (token.band !== 'SAT_FI') return [];
      const targets = regularOutIds.includes('rf_out_2') ? ['rf_out_2'] : regularOutIds;
      const isPassiveSat2 = model.id === 'ikusi-2850';
      if (!isPassiveSat2 && isUnpowered) return [];
      return targets.map((outPortId) => ({
        outPortId,
        token: isPassiveSat2 ? token : { ...token, amplified: true },
      }));
    }

    if (isUnpowered) return [];

    if (inPortId === 'rf_in_fm') {
      if (token.band !== 'FM') return [];
      return regularOutIds.map((outPortId) => ({
        outPortId,
        token: { ...token, amplified: true },
      }));
    }

    if (inPortId === 'rf_in_vhf') {
      const accepts =
        token.band === 'DAB' || (token.band === 'FM' && model.id === 'alcad-ca-360');
      if (!accepts) return [];
      return regularOutIds.map((outPortId) => ({
        outPortId,
        token: { ...token, amplified: true },
      }));
    }

    if (inPortId === 'rf_in_terr') {
      if (token.band === 'FM' || token.band === 'DAB') {
        return regularOutIds.map((outPortId) => ({
          outPortId,
          token: { ...token, amplified: true },
        }));
      }
      return [];
    }

    if (inPortId.startsWith('rf_in_uhf') || inPortId === 'rf_in') {
      // Avant 12 / Avant 12 SAT / CAD-824 have combined VHF/UHF/DAB inputs
      const acceptsDab =
        token.band === 'DAB' &&
        (model.id === 'televes-532201' ||
          model.id === 'televes-532202' ||
          model.id === 'alcad-cad-824');
      if (!acceptsDab) return [];
      return regularOutIds.map((outPortId) => ({
        outPortId,
        token: { ...token, amplified: true },
      }));
    }

    if (inPortId === 'rf_in_sat') {
      if (token.band !== 'SAT_FI') return [];
      // Dual-output SAT headends (532202, 85140) route TV+SAT to rf_out_2
      const targets = regularOutIds.includes('rf_out_2') ? ['rf_out_2'] : regularOutIds;
      return targets.map((outPortId) => ({
        outPortId,
        token: { ...token, amplified: true },
      }));
    }

    if (inPortId === 'rf_in_sat1') {
      if (token.band !== 'SAT_FI') return [];
      const targets = regularOutIds.includes('rf_out_1') ? ['rf_out_1'] : regularOutIds;
      return targets.map((outPortId) => ({
        outPortId,
        token: { ...token, amplified: true },
      }));
    }

    return [];
  }

  // 4. Passive components (mixers, splitters, attenuators, LTE filters)
  if (model.family === 'passive' && model.subtype !== 'load_75ohm') {
    if (model.subtype === 'mixer_matv_sat') {
      if (inPortId === 'rf_in_terr') {
        if (token.band === 'FM' || token.band === 'DAB') {
          return regularOutIds.map((outPortId) => ({ outPortId, token }));
        }
        return [];
      }
      if (inPortId === 'rf_in_sat1' || inPortId === 'rf_in_sat') {
        if (token.band !== 'SAT_FI') return [];
        const targets = regularOutIds.includes('rf_out_1') ? ['rf_out_1'] : regularOutIds;
        return targets.map((outPortId) => ({ outPortId, token }));
      }
      if (inPortId === 'rf_in_sat2') {
        if (token.band !== 'SAT_FI') return [];
        const targets = regularOutIds.includes('rf_out_2') ? ['rf_out_2'] : regularOutIds;
        return targets.map((outPortId) => ({ outPortId, token }));
      }
      return [];
    }

    if (model.subtype === 'filter_lte') {
      if (token.band === 'SAT_FI') return [];
      return regularOutIds.map((outPortId) => ({ outPortId, token }));
    }

    if (
      model.subtype === 'attenuator_fixed' ||
      model.subtype === 'attenuator_variable' ||
      isSplitterSubtype(model.subtype)
    ) {
      if (!modelPassesFreq(model, token.band)) return [];
      return outPorts.map((p) => ({ outPortId: p.id, token }));
    }
  }

  return [];
}

/**
 * Evaluates required additional broadcast services (FM, DAB, 1 or 2 satellite dishes)
 * as Layer 1 (`scenario_objective`) verification rules.
 * Returns an empty array when the scenario does not require any extra services.
 */
export function evaluateRequiredServices(params: {
  project: ProjectDocument;
  scenario: PracticeScenario;
  catalogMap: Record<string, CatalogEquipmentModel>;
  simulation: SimulationResult;
}): EvaluatedRule[] {
  const { project, scenario, catalogMap, simulation } = params;
  const req = scenario.requiredServices;
  if (!req || (!req.fm && !req.dab && req.satDishes === 0)) {
    return [];
  }

  const faults = project.activeFaults ?? [];
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
  const unpoweredIds = new Set(
    simulation.equipmentDiagnostics.filter((d) => d.code === 'unpowered').map((d) => d.nodeId),
  );

  // Build valid active RF link adjacency (consistent with simulator.ts)
  const validLinks: PlacedLink[] = [];
  for (const link of project.links) {
    const res = validateLink({
      candidate: link,
      nodes: project.nodes,
      existingLinks: validLinks,
      catalogMap,
    });
    if (res.valid) validLinks.push(link);
  }

  const outgoingByPort = new Map<string, PlacedLink[]>();
  for (const link of validLinks) {
    if (link.linkType === 'dc_power') continue;
    const srcModel = catalogMap[nodeMap.get(link.sourceNodeId)?.modelId ?? ''];
    const dstModel = catalogMap[nodeMap.get(link.targetNodeId)?.modelId ?? ''];
    if (srcModel?.subtype === 'load_75ohm' || dstModel?.subtype === 'load_75ohm') continue;
    if (isLinkCut(link, faults)) continue;

    const from = portKey(link.sourceNodeId, link.sourcePortId);
    const list = outgoingByPort.get(from);
    if (list) list.push(link);
    else outgoingByPort.set(from, [link]);
  }

  // Propagate service tokens via BFS over (nodeId:portId, token)
  const tokensAtPort = new Map<string, Map<string, ServiceToken>>();
  const queue: Array<{ key: string; token: ServiceToken }> = [];

  const enqueue = (key: string, token: ServiceToken) => {
    let bag = tokensAtPort.get(key);
    if (!bag) {
      bag = new Map();
      tokensAtPort.set(key, bag);
    }
    const tk = tokenKey(token);
    if (!bag.has(tk)) {
      bag.set(tk, token);
      queue.push({ key, token });
    }
  };

  // Seed tokens at FM, DAB, FM+DAB, and SAT dish antennas
  const fmAntennas: PlacedNode[] = [];
  const dabAntennas: PlacedNode[] = [];
  const satDishes: PlacedNode[] = [];

  for (const node of project.nodes) {
    const model = catalogMap[node.modelId];
    if (!model || model.family !== 'antenna') continue;
    const sb = model.rfSpecs.serviceBand;
    const failed = isNodeFailed(node.id, faults);
    const outPort = model.ports.find((p) => p.role === 'rf' && p.direction === 'out');

    if (sb === 'FM' || sb === 'FM_DAB') {
      fmAntennas.push(node);
      if (!failed && outPort) {
        enqueue(portKey(node.id, outPort.id), {
          band: 'FM',
          sourceAntennaId: node.id,
          amplified: false,
        });
      }
    }
    if (sb === 'BIII_DAB' || sb === 'FM_DAB') {
      dabAntennas.push(node);
      if (!failed && outPort) {
        enqueue(portKey(node.id, outPort.id), {
          band: 'DAB',
          sourceAntennaId: node.id,
          amplified: false,
        });
      }
    }
    if (sb === 'SAT_FI' || model.subtype === 'dish_sat') {
      satDishes.push(node);
      if (!failed && outPort) {
        enqueue(portKey(node.id, outPort.id), {
          band: 'SAT_FI',
          sourceAntennaId: node.id,
          amplified: false,
        });
      }
    }
  }

  while (queue.length > 0) {
    const { key, token } = queue.shift() as { key: string; token: ServiceToken };
    const colon = key.indexOf(':');
    const nodeId = key.slice(0, colon);
    const portId = key.slice(colon + 1);
    const node = nodeMap.get(nodeId);
    if (!node) continue;
    const model = catalogMap[node.modelId];
    if (!model) continue;

    // Forward along external outgoing RF links
    for (const link of outgoingByPort.get(key) ?? []) {
      enqueue(portKey(link.targetNodeId, link.targetPortId), token);
    }

    // Internal transitions through non-antenna equipment
    if (model.family !== 'antenna' && !isNodeFailed(node.id, faults)) {
      const transitions = getInternalTransitions(
        model,
        portId,
        token,
        unpoweredIds.has(node.id),
      );
      for (const tr of transitions) {
        enqueue(portKey(node.id, tr.outPortId), tr.token);
      }
    }
  }

  const getPortTokens = (nodeId: string, portId: string): ServiceToken[] =>
    Array.from(tokensAtPort.get(portKey(nodeId, portId))?.values() ?? []);

  const ritsExits = project.nodes.filter((n) => {
    const m = catalogMap[n.modelId];
    return m?.family === 'distribution_exit' || m?.subtype === 'rits_output';
  });
  const primaryExit = ritsExits[0];
  const exitModel = primaryExit ? catalogMap[primaryExit.modelId] : undefined;
  const hasSecondCablePort = Boolean(exitModel?.ports.some((p) => p.id === 'rf_in_2'));

  const cable1Tokens = primaryExit ? getPortTokens(primaryExit.id, 'rf_in') : [];
  const cable2Tokens =
    primaryExit && hasSecondCablePort ? getPortTokens(primaryExit.id, 'rf_in_2') : [];

  const sourceCitation = `Enunciat ${scenario.id} (${scenario.statementCode ?? scenario.version})`;
  const rules: EvaluatedRule[] = [];

  // Helper for terrestrial MATV auxiliary services (FM and DAB)
  const evalTerrestrialService = (opts: {
    id: string;
    band: 'FM' | 'DAB';
    titleCa: string;
    antennas: PlacedNode[];
    missingAntennaMsg: string;
    unamplifiedMsg: string;
    missingCableMsg: string;
  }): EvaluatedRule => {
    const c1 = cable1Tokens.filter((t) => t.band === opts.band);
    const c2 = cable2Tokens.filter((t) => t.band === opts.band);
    const c1Amp = c1.some((t) => t.amplified);
    const c2Amp = hasSecondCablePort ? c2.some((t) => t.amplified) : true;
    const anyAmpAnywhere = Array.from(tokensAtPort.values()).some((bag) =>
      Array.from(bag.values()).some((t) => t.band === opts.band && t.amplified),
    );
    const anyAtExitUnamp = [...c1, ...c2].some((t) => !t.amplified);

    const pass = Boolean(primaryExit) && c1Amp && c2Amp;
    let causeCa: string | undefined;
    if (!pass) {
      if (opts.antennas.length === 0) {
        causeCa = opts.missingAntennaMsg;
      } else if (!primaryExit) {
        causeCa = 'Falta el punt de sortida a la xarxa de distribució RITS.';
      } else if (!anyAmpAnywhere) {
        causeCa = anyAtExitUnamp
          ? `${opts.unamplifiedMsg} El senyal arriba a la sortida sense passar per cap etapa amplificadora activa.`
          : opts.unamplifiedMsg;
      } else {
        causeCa = opts.missingCableMsg;
      }
    }

    return {
      id: opts.id,
      layer: 'scenario_objective',
      titleCa: opts.titleCa,
      status: pass ? 'compleix' : 'no_compleix',
      measuredValue: pass ? 1 : 0,
      roundedValue: pass ? 1 : 0,
      limitDisplay: 'Captat, amplificat i distribuït als 2 cables',
      unit: 'servei',
      operator: 'boolean',
      evaluationPointCa: 'Sortida de capçalera (cables 1 i 2)',
      sourceCitation,
      causeCa,
    };
  };

  if (req.fm) {
    rules.push(
      evalTerrestrialService({
        id: 'objective_service_fm',
        band: 'FM',
        titleCa: 'Servei addicional · Captació i amplificació de ràdio FM (88–108 MHz)',
        antennas: fmAntennas,
        missingAntennaMsg:
          'Falta una antena de FM (p. ex. Televés 1201 o combinada FM+DAB Iskra).',
        unamplifiedMsg:
          "L'antena de FM no està connectada a cap amplificador actiu i alimentat amb entrada FM/FM+DAB (p. ex. Televés 509012, banda ampla o central programable).",
        missingCableMsg:
          'El senyal FM amplificat no arriba als dos cables coaxials de sortida cap a la xarxa de distribució.',
      }),
    );
  }

  if (req.dab) {
    rules.push(
      evalTerrestrialService({
        id: 'objective_service_dab',
        band: 'DAB',
        titleCa: 'Servei addicional · Captació i amplificació de ràdio DAB (banda III)',
        antennas: dabAntennas,
        missingAntennaMsg:
          'Falta una antena de DAB banda III (p. ex. Televés 1050 o combinada FM+DAB Iskra).',
        unamplifiedMsg:
          "L'antena de DAB no està connectada a cap amplificador actiu i alimentat compatible amb banda III / DAB (p. ex. Televés 509012, 508312, banda ampla o central programable).",
        missingCableMsg:
          'El senyal DAB amplificat no arriba als dos cables coaxials de sortida cap a la xarxa de distribució.',
      }),
    );
  }

  if (req.satDishes > 0) {
    const sat1Amp = new Set(
      cable1Tokens.filter((t) => t.band === 'SAT_FI' && t.amplified).map((t) => t.sourceAntennaId),
    );
    const sat2Amp = new Set(
      cable2Tokens.filter((t) => t.band === 'SAT_FI' && t.amplified).map((t) => t.sourceAntennaId),
    );
    const sat1Any = new Set(
      cable1Tokens.filter((t) => t.band === 'SAT_FI').map((t) => t.sourceAntennaId),
    );
    const sat2Any = new Set(
      cable2Tokens.filter((t) => t.band === 'SAT_FI').map((t) => t.sourceAntennaId),
    );

    const hasCollision = sat1Any.size > 1 || sat2Any.size > 1;
    const distinctDeliveredAmp = new Set([...sat1Amp, ...sat2Amp]);

    let pass = false;
    let causeCa: string | undefined;

    if (satDishes.length < req.satDishes) {
      causeCa =
        req.satDishes === 1
          ? 'Falta instal·lar 1 antena parabòlica de FI satèl·lit (p. ex. Televés 7903 + LNB 7475).'
          : `Falten antenes parabòliques: l'enunciat en demana 2 i només n'hi ha ${satDishes.length} al muntatge.`;
    } else if (!primaryExit) {
      causeCa = 'Falta el punt de sortida a la xarxa de distribució RITS.';
    } else if (hasCollision) {
      causeCa =
        "Dues parabòliques conflueixen al mateix cable coaxial: en ICT cada parabòlica ha de baixar per un cable independent (cable 1 MATV + SAT1 i cable 2 MATV + SAT2).";
    } else if (req.satDishes === 1) {
      if (sat1Amp.size === 1 || sat2Amp.size === 1) {
        pass = true;
      } else if (sat1Any.size > 0 || sat2Any.size > 0) {
        causeCa =
          "El senyal de la parabòlica arriba a la sortida però sense amplificació activa de FI satèl·lit (cal amplificar-lo, p. ex. amb Televés 508012, 5363 o central amb entrada FI amplificada).";
      } else {
        causeCa =
          "La parabòlica no arriba amplificada a la sortida de distribució RITS (cal amplificador de FI satèl·lit alimentat i mesclador MATV+SAT o central amb sortida TV+SAT).";
      }
    } else {
      // req.satDishes === 2
      if (!hasSecondCablePort) {
        causeCa =
          "La sortida de distribució utilitzada no disposa d'entrada per al segon cable (SAT2).";
      } else if (sat1Amp.size === 1 && sat2Amp.size === 1) {
        const d1 = Array.from(sat1Amp)[0];
        const d2 = Array.from(sat2Amp)[0];
        if (d1 !== d2) {
          pass = true;
        } else {
          causeCa =
            'Ambdós cables porten el senyal de la mateixa parabòlica: cal distribuir 2 parabòliques independents (SAT1 al cable 1 i SAT2 al cable 2).';
        }
      } else if (sat1Any.size === 1 && sat2Any.size === 1 && (sat1Amp.size < 1 || sat2Amp.size < 1)) {
        causeCa =
          "Una o totes dues parabòliques arriben sense amplificació activa de FI (recorda que l'entrada SAT2 de la Ikusi ONE SAT és passiva i requereix amplificador extern de FI).";
      } else {
        causeCa =
          "Cal que les 2 parabòliques arribin amplificades en cables separats: SAT1 al cable 1 i SAT2 al cable 2 (p. ex. amb dos amplificadors de FI i mesclador MATV+2×SAT Televés 740710 o dos MiniKom 5363).";
      }
    }

    const deliveredCount =
      req.satDishes === 1
        ? pass
          ? 1
          : 0
        : hasCollision
          ? 0
          : distinctDeliveredAmp.size;

    rules.push({
      id: 'objective_service_sat',
      layer: 'scenario_objective',
      titleCa:
        req.satDishes === 1
          ? "Servei addicional · Captació i amplificació d'1 parabòlica FI (950–2150 MHz)"
          : 'Servei addicional · Captació i amplificació de 2 parabòliques FI (SAT1 i SAT2)',
      status: pass ? 'compleix' : 'no_compleix',
      measuredValue: deliveredCount,
      roundedValue: deliveredCount,
      limitDisplay:
        req.satDishes === 1
          ? '1 parabòlica amplificada a la sortida'
          : '2 parabòliques amplificades (SAT1 a cable 1, SAT2 a cable 2)',
      unit: 'parabòliques',
      operator: '>=',
      evaluationPointCa:
        req.satDishes === 1
          ? 'Sortida de capçalera (MATV + SAT)'
          : 'Sortida de capçalera (cable 1 SAT1 i cable 2 SAT2)',
      sourceCitation,
      causeCa,
    });
  }

  return rules;
}
