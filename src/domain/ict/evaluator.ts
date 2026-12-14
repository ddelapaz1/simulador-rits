import type {
  CatalogEquipmentModel,
  ChannelSample,
  EvaluatedRule,
  IctProfileRuleDef,
  IctProfileVersion,
  PracticeScenario,
  ProjectDocument,
  ProjectVerificationSummary,
  RuleStatus,
  SignalNature,
  SimulationResult,
} from '../../contracts';
import { roundToStep } from '../rf/rounding';
import { resolveScenarioMuxes } from '../seed/studentVariant';
import { loadIctProfileById, loadIctProfileForDate } from './profileLoader';
import { evaluateRequiredServices } from './serviceEvaluator';

const TWO_CABLES_RULE_ID = 'distribution_two_cables_matv_sat';
const TWO_CABLES_TITLE =
  'Dos coaxials cap a la xarxa de distribució: cable 1 (MATV + SAT1) i cable 2 (MATV + SAT2)';
const TWO_CABLES_CITATION =
  "RD 346/2011 (BOE-A-2011-5834) · Anexo I (xarxes de distribució i dispersió duplicades; la captació SAT no és obligatòria)";
/** Diferència màxima admesa entre els nivells d'un mateix múltiplex als dos cables. */
const TWO_CABLES_MAX_LEVEL_DIFF_DB = 3.0;

function evaluateDuplicatedDistribution(
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
  simulation: SimulationResult,
  muxes: { muxId: string; channel: number }[],
  requiredSatDishes = 0,
): EvaluatedRule {
  const base = {
    id: TWO_CABLES_RULE_ID,
    layer: 'ict_regulation' as const,
    titleCa: TWO_CABLES_TITLE,
    limitDisplay: `2 cables amb tots els canals MATV (dif. ≤ ${TWO_CABLES_MAX_LEVEL_DIFF_DB.toFixed(1)} dB); SAT opcional`,
    unit: 'cables',
    operator: '>=' as const,
    sourceCitation: TWO_CABLES_CITATION,
  };
  const allExits = project.nodes.filter((n) => catalogMap[n.modelId]?.family === 'distribution_exit');
  // Només s'avaluen les sortides amb entrada per al segon cable (models de catàleg actuals)
  const exits = allExits.filter((n) => catalogMap[n.modelId]?.ports.some((p) => p.id === 'rf_in_2'));
  if (allExits.length > 0 && exits.length === 0) {
    return {
      ...base,
      status: 'no_aplica',
      measuredValue: null,
      roundedValue: null,
      evaluationPointCa: 'Sortida a la xarxa de distribució',
      causeCa: 'La sortida utilitzada no té entrada per al segon cable.',
    };
  }
  if (exits.length === 0) {
    return {
      ...base,
      status: 'no_avaluable',
      measuredValue: null,
      roundedValue: null,
      evaluationPointCa: 'Sortida a la xarxa de distribució',
      causeCa: 'No hi ha cap sortida a la xarxa de distribució al muntatge.',
    };
  }

  const problems: string[] = [];
  let okCables = 0;
  let totalCables = 0;
  for (const exit of exits) {
    const cables = [
      { portId: 'rf_in', labelCa: 'cable 1 (MATV + SAT1)' },
      { portId: 'rf_in_2', labelCa: 'cable 2 (MATV + SAT2)' },
    ];
    const levelsByCable: Map<string, number | null>[] = [];
    for (const cable of cables) {
      totalCables += 1;
      const connected = project.links.some(
        (l) =>
          (l.targetNodeId === exit.id && l.targetPortId === cable.portId) ||
          (l.sourceNodeId === exit.id && l.sourcePortId === cable.portId),
      );
      if (!connected) {
        problems.push(`No arriba el ${cable.labelCa} a la sortida.`);
        levelsByCable.push(new Map());
        continue;
      }
      const point = simulation.measurementPoints[`${exit.id}:${cable.portId}`];
      const levels = new Map<string, number | null>(
        (point?.channels ?? []).map((c) => [c.muxId, c.levelDbuv]),
      );
      levelsByCable.push(levels);
      const missing = muxes.filter((m) => (levels.get(m.muxId) ?? null) === null);
      if (missing.length > 0) {
        problems.push(
          `El ${cable.labelCa} no porta tots els canals MATV (falten ${missing
            .map((m) => `${m.muxId} C${m.channel}`)
            .join(', ')}).`,
        );
        continue;
      }
      okCables += 1;
    }
    // Els dos cables han de sortir de la mateixa capçalera (mateix senyal MATV)
    const [first, second] = levelsByCable;
    for (const m of muxes) {
      const a = first.get(m.muxId);
      const b = second.get(m.muxId);
      if (a == null || b == null) continue;
      if (Math.abs(a - b) > TWO_CABLES_MAX_LEVEL_DIFF_DB) {
        problems.push(
          `El ${m.muxId} C${m.channel} arriba amb nivells molt diferents als dos cables (${a.toFixed(1)} i ${b.toFixed(1)} dBµV): els dos cables han de sortir de la capçalera (p. ex. amb un repartidor).`,
        );
        okCables = Math.min(okCables, 1);
        break;
      }
    }
  }

  return {
    ...base,
    status: problems.length === 0 ? 'compleix' : 'no_compleix',
    measuredValue: okCables,
    roundedValue: okCables,
    limitDisplay: base.limitDisplay.replace('2 cables', `${totalCables} cables`),
    evaluationPointCa: 'Sortida a la xarxa de distribució (canalització principal)',
    causeCa:
      problems.length > 0
        ? problems.join(' ')
        : requiredSatDishes > 0
          ? 'Baixen els dos coaxials amb tots els canals MATV. El compliment dels serveis de satèl·lit sol·licitats es verifica als objectius de l’enunciat.'
          : 'Baixen els dos coaxials amb tots els canals MATV. El SAT1/SAT2 no és obligatori i el simulador no en genera senyal.',
  };
}

export interface EvaluateProjectParams {
  project: ProjectDocument;
  scenario: PracticeScenario;
  simulation: SimulationResult;
  catalogMap: Record<string, CatalogEquipmentModel>;
  profile?: IctProfileVersion;
  ictProfile?: IctProfileVersion;
}

function formatLimitDisplay(rule: IctProfileRuleDef): string {
  switch (rule.operator) {
    case 'between':
      return `${rule.min}–${rule.max} ${rule.unit}`;
    case 'boolean':
      return 'Evidència documental requerida';
    default:
      return `${rule.operator} ${rule.value} ${rule.unit}`;
  }
}

function getEffectiveNodeChannel(
  node: ProjectDocument['nodes'][number],
  project: ProjectDocument,
): number | undefined {
  const altered = project.activeFaults?.find(
    (f) => f.type === 'altered_config' && f.targetNodeId === node.id,
  );
  return altered?.forcedChannel ?? node.settings.channel;
}

function getBroadbandNodes(
  project: ProjectDocument,
  catalogMap: Record<string, CatalogEquipmentModel>,
) {
  return project.nodes.filter((node) => {
    const model = catalogMap[node.modelId];
    return (
      (model?.family === 'broadband' || model?.family === 'programmable') &&
      !model.rfSpecs.serviceBand
    );
  });
}

function computeNatureTilt(
  samples: ChannelSample[],
  plannedEqualizationTiltDb?: number,
): { tilt: number | null; natureCount: number } {
  const active = samples.filter((s) => s.levelDbuv !== null);
  const byNature = new Map<SignalNature, ChannelSample[]>();
  for (const s of active) {
    const group = byNature.get(s.nature);
    if (group) group.push(s);
    else byNature.set(s.nature, [s]);
  }

  let worstTilt: number | null = null;
  let maxGroupSize = 0;

  for (const group of byNature.values()) {
    if (group.length > maxGroupSize) maxGroupSize = group.length;
    if (group.length < 2) continue;

    const adjustedLevels = group.map((s) => {
      const level = s.levelDbuv as number;
      if (!plannedEqualizationTiltDb) return level;
      const t = Math.max(0, Math.min(1, (s.frequencyMhz - 470) / (694 - 470)));
      return level - plannedEqualizationTiltDb * t;
    });

    const spread = Math.max(...adjustedLevels) - Math.min(...adjustedLevels);
    if (worstTilt === null || spread > worstTilt) {
      worstTilt = spread;
    }
  }

  return { tilt: worstTilt, natureCount: maxGroupSize };
}

/**
 * Evaluates a simulated RITS project in three distinct verification layers:
 *   1. `scenario_objective` — practice target levels and tolerances per mux
 *   2. `equipment_operation` — physical wiring, 75 Ω terminations, PSU load, and datasheet limits
 *   3. `ict_regulation` — declarative regulatory rules from `reglas/perfil-ict.yaml`
 */
export function evaluateProject({
  project,
  scenario,
  simulation,
  catalogMap,
  profile,
  ictProfile,
}: EvaluateProjectParams): ProjectVerificationSummary {
  const activeProfile =
    profile ??
    ictProfile ??
    (project.statementDate
      ? loadIctProfileForDate(project.statementDate)
      : loadIctProfileById(project.ictProfileId));

  const step = activeProfile.roundingStepDb;
  const resolvedMuxes = resolveScenarioMuxes(
    scenario,
    project.effectiveSeed || scenario.baseSeed,
  );
  const rules: EvaluatedRule[] = [];

  const headendPoint = simulation.headendOutputPointId
    ? simulation.measurementPoints[simulation.headendOutputPointId]
    : undefined;
  const headendSamples = headendPoint?.channels ?? [];

  // =========================================================================
  // LAYER 1: scenario_objective (Consignes de pràctica per múltiplex)
  // =========================================================================
  for (const mux of resolvedMuxes) {
    const sample = headendSamples.find((s) => s.muxId === mux.muxId || s.channel === mux.channel);
    const minTarget = roundToStep(mux.targetHeadendOutputDbuv - mux.toleranceDb, step);
    const maxTarget = roundToStep(mux.targetHeadendOutputDbuv + mux.toleranceDb, step);
    const limitDisplay = `${mux.targetHeadendOutputDbuv.toFixed(1)} ± ${mux.toleranceDb.toFixed(1)} dBµV`;

    if (!headendPoint || !sample || sample.levelDbuv === null) {
      rules.push({
        id: `objective_${mux.muxId}`,
        layer: 'scenario_objective',
        titleCa: `Consigna sortida capçalera · ${mux.label} (C${mux.channel})`,
        status: mux.mandatory ? 'no_compleix' : 'no_aplica',
        measuredValue: null,
        roundedValue: null,
        limitDisplay,
        unit: 'dBµV',
        operator: 'between',
        evaluationPointCa: 'Sortida de capçalera (RITS)',
        channel: mux.channel,
        muxId: mux.muxId,
        sourceCitation: `Enunciat ${scenario.id} v${scenario.version}`,
        causeCa: sample?.absentReason ?? 'Senyal absent a la sortida de capçalera.',
      });
      continue;
    }

    const rounded = roundToStep(sample.levelDbuv, step);
    const inBand = rounded >= minTarget && rounded <= maxTarget;
    const status: RuleStatus = inBand && sample.reliable ? 'compleix' : 'no_compleix';
    let causeCa: string | undefined;
    if (!sample.reliable) {
      causeCa = 'Nivell no fiable per sobrecàrrega o col·lisió al canal.';
    } else if (!inBand) {
      causeCa =
        rounded < minTarget
          ? `Nivell per sota de la consigna (${rounded.toFixed(1)} < ${minTarget.toFixed(1)} dBµV).`
          : `Nivell per sobre de la consigna (${rounded.toFixed(1)} > ${maxTarget.toFixed(1)} dBµV).`;
    }

    rules.push({
      id: `objective_${mux.muxId}`,
      layer: 'scenario_objective',
      titleCa: `Consigna sortida capçalera · ${mux.label} (C${mux.channel})`,
      status,
      measuredValue: sample.levelDbuv,
      roundedValue: rounded,
      limitDisplay,
      unit: 'dBµV',
      operator: 'between',
      evaluationPointCa: 'Sortida de capçalera (RITS)',
      channel: mux.channel,
      muxId: mux.muxId,
      sourceCitation: `Enunciat ${scenario.id} v${scenario.version}`,
      causeCa,
    });
  }

  // Additional required services (FM, DAB, 1–2 satellite dishes) when requested by the statement
  rules.push(
    ...evaluateRequiredServices({
      project,
      scenario,
      catalogMap,
      simulation,
    }),
  );

  // =========================================================================
  // LAYER 2: equipment_operation (Muntatge, alimentació i límits de fabricant)
  // =========================================================================
  const hardWiringErrors = simulation.wiringErrors.filter((w) => w.severity === 'error');
  rules.push({
    id: 'equip_wiring_integrity',
    layer: 'equipment_operation',
    titleCa: 'Integritat del cablejat i compatibilitat F / Z / CC',
    status: hardWiringErrors.length === 0 ? 'compleix' : 'no_compleix',
    measuredValue: hardWiringErrors.length,
    roundedValue: hardWiringErrors.length,
    limitDisplay: '0 errors de cablejat',
    unit: 'errors',
    operator: '<=',
    evaluationPointCa: 'Esquema complet de capçalera',
    sourceCitation: 'Regles de muntatge RITS i connectors',
    causeCa: hardWiringErrors[0]?.messageCa,
  });

  const unterminatedWarnings = simulation.wiringErrors.filter(
    (w) => w.code === 'unterminated_75ohm',
  );
  const hasTerminablePorts = project.nodes.some((n) =>
    catalogMap[n.modelId]?.ports.some((p) => p.requires75OhmTerminationWhenUnused),
  );
  rules.push({
    id: 'equip_terminations_75ohm',
    layer: 'equipment_operation',
    titleCa: 'Terminació amb càrrega de 75 Ω en ports Z / sortides lliures',
    status: !hasTerminablePorts
      ? 'no_aplica'
      : unterminatedWarnings.length === 0
        ? 'compleix'
        : 'no_compleix',
    measuredValue: unterminatedWarnings.length,
    roundedValue: unterminatedWarnings.length,
    limitDisplay: '0 ports sense càrrega 75 Ω',
    unit: 'ports',
    operator: '<=',
    evaluationPointCa: 'Ports Z i sortides lliures',
    sourceCitation: 'RD 346/2011 ap. 4.3 (impedància 75 Ω) i bones pràctiques',
    causeCa: unterminatedWarnings[0]?.messageCa,
  });

  // PSU checks
  for (const psu of simulation.powerSummary) {
    const psuModel = catalogMap[psu.psuModelId];
    const psuName = psuModel?.nameCa ?? psu.psuModelId;
    rules.push({
      id: `equip_psu_${psu.psuNodeId}`,
      layer: 'equipment_operation',
      titleCa: `Capacitat de corrent · ${psuName}`,
      status: psu.failedByFault || psu.overloaded ? 'no_compleix' : 'compleix',
      measuredValue: psu.totalLoadMa,
      roundedValue: psu.totalLoadMa,
      limitDisplay: `<= ${psu.maxOutputCurrentMa} mA`,
      unit: 'mA',
      operator: '<=',
      evaluationPointCa: psuName,
      sourceCitation: psuModel?.provenance[0]?.documentCode ?? 'Fitxa tècnica font CC',
      causeCa: psu.failedByFault
        ? "Avaria activa a la font d'alimentació."
        : psu.overloaded
          ? `Consum total (${psu.totalLoadMa} mA) superior al màxim de la font (${psu.maxOutputCurrentMa} mA).`
          : undefined,
    });
  }

  // Unpowered equipment diagnostics
  for (const diag of simulation.equipmentDiagnostics.filter((d) => d.code === 'unpowered')) {
    const model = catalogMap[diag.modelId];
    rules.push({
      id: `equip_power_${diag.nodeId}`,
      layer: 'equipment_operation',
      titleCa: `Alimentació +24 Vcc · ${model?.nameCa ?? diag.modelId}`,
      status: 'no_compleix',
      measuredValue: 0,
      roundedValue: 0,
      limitDisplay: 'Alimentat (+24 Vcc)',
      unit: 'Vcc',
      operator: 'boolean',
      evaluationPointCa: model?.nameCa ?? diag.nodeId,
      sourceCitation: 'Fitxa tècnica del mòdul',
      causeCa: diag.messageCa,
    });
  }

  // Channel collision diagnostics
  for (const diag of simulation.equipmentDiagnostics.filter((d) => d.code === 'channel_collision')) {
    const model = catalogMap[diag.modelId];
    rules.push({
      id: `equip_collision_${diag.nodeId}_c${diag.channel ?? 'x'}`,
      layer: 'equipment_operation',
      titleCa: `Absència de col·lisió de canal · C${diag.channel ?? '?'}`,
      status: 'no_compleix',
      measuredValue: 1,
      roundedValue: 1,
      limitDisplay: '0 col·lisions',
      unit: 'col·lisions',
      operator: '<=',
      evaluationPointCa: model?.nameCa ?? diag.nodeId,
      channel: diag.channel,
      sourceCitation: 'Assignació de canals UHF',
      causeCa: diag.messageCa,
    });
  }

  // Active amplifier input/output datasheet limit rules
  for (const node of project.nodes) {
    const model = catalogMap[node.modelId];
    if (
      !model ||
      model.rfSpecs.serviceBand === 'SAT_FI' ||
      (model.family !== 'monocanal' &&
        model.family !== 'broadband' &&
        model.family !== 'programmable')
    ) {
      continue;
    }

    const inputDiag = simulation.equipmentDiagnostics.find(
      (d) => d.nodeId === node.id && d.code === 'input_overload',
    );
    const outputDiag = simulation.equipmentDiagnostics.find(
      (d) => d.nodeId === node.id && d.code === 'output_overload',
    );
    const invalidSettingDiag = simulation.equipmentDiagnostics.find(
      (d) => d.nodeId === node.id && d.code === 'invalid_setting',
    );

    if (invalidSettingDiag) {
      rules.push({
        id: `equip_setting_${node.id}`,
        layer: 'equipment_operation',
        titleCa: `Rang de configuració · ${model.nameCa}`,
        status: 'no_compleix',
        measuredValue: invalidSettingDiag.measuredValue ?? null,
        roundedValue:
          invalidSettingDiag.measuredValue !== undefined
            ? roundToStep(invalidSettingDiag.measuredValue, step)
            : null,
        limitDisplay:
          invalidSettingDiag.limitValue !== undefined
            ? `${invalidSettingDiag.limitValue}`
            : 'Dins de rang',
        unit: 'dB',
        operator: 'between',
        evaluationPointCa: model.nameCa,
        channel: invalidSettingDiag.channel,
        sourceCitation: model.provenance[0]?.documentCode ?? 'Fitxa tècnica del fabricant',
        causeCa: invalidSettingDiag.messageCa,
      });
    }

    const effectiveChannel = getEffectiveNodeChannel(node, project);

    if (model.rfSpecs.maxInputDbuv !== undefined) {
      const relevantSamples =
        model.family === 'monocanal'
          ? (simulation.measurementPoints[`${node.id}:rf_in_a`]?.channels ?? []).filter(
              (c) => c.channel === effectiveChannel && c.levelDbuv !== null,
            )
          : model.ports
              .filter((p) => p.role === 'rf' && p.direction === 'in')
              .flatMap((p) => simulation.measurementPoints[`${node.id}:${p.id}`]?.channels ?? [])
              .filter((c) => c.levelDbuv !== null);

      if (inputDiag || relevantSamples.length > 0) {
        const maxIn =
          inputDiag?.measuredValue ??
          Math.max(...relevantSamples.map((c) => c.levelDbuv as number));
        const roundedIn = roundToStep(maxIn, step);
        const limitIn = roundToStep(inputDiag?.limitValue ?? model.rfSpecs.maxInputDbuv, step);
        const isDidactic =
          inputDiag?.isDidacticLimit ??
          model.unknownFields.some((u) => u.field === 'maxInputDbuv');

        rules.push({
          id: `equip_max_input_${node.id}`,
          layer: 'equipment_operation',
          titleCa: `Nivell màxim d'entrada · ${model.nameCa}`,
          status: inputDiag ? 'no_compleix' : roundedIn <= limitIn ? 'compleix' : 'no_compleix',
          measuredValue: maxIn,
          roundedValue: roundedIn,
          limitDisplay: `<= ${limitIn.toFixed(1)} dBµV`,
          unit: 'dBµV',
          operator: '<=',
          evaluationPointCa: `${model.nameCa} (entrada)`,
          channel: inputDiag?.channel ?? effectiveChannel,
          sourceCitation: model.provenance[0]?.documentCode ?? 'Fitxa tècnica del fabricant',
          causeCa: inputDiag?.messageCa,
          isDidacticEstimate: isDidactic || undefined,
        });
      }
    }

    if (model.rfSpecs.maxOutputDbuv !== undefined) {
      const relevantSamples =
        model.family === 'monocanal'
          ? (simulation.measurementPoints[`${node.id}:rf_out_b`]?.channels ?? []).filter(
              (c) => c.channel === effectiveChannel && c.levelDbuv !== null,
            )
          : model.ports
              .filter((p) => p.role === 'rf' && p.direction === 'out')
              .flatMap((p) => simulation.measurementPoints[`${node.id}:${p.id}`]?.channels ?? [])
              .filter((c) => c.levelDbuv !== null);

      if (outputDiag || relevantSamples.length > 0) {
        const maxOut =
          outputDiag?.measuredValue ??
          Math.max(...relevantSamples.map((c) => c.levelDbuv as number));
        const roundedOut = roundToStep(maxOut, step);
        let limitOut = outputDiag?.limitValue ?? model.rfSpecs.maxOutputDbuv;
        if (
          outputDiag === undefined &&
          (model.family === 'broadband' || model.family === 'programmable') &&
          relevantSamples.length >= 2
        ) {
          limitOut = limitOut - 7.5 * Math.log10(relevantSamples.length - 1);
        }
        const roundedLimitOut = roundToStep(limitOut, step);
        const isDidactic =
          outputDiag?.isDidacticLimit ??
          (model.unknownFields.some((u) => u.field === 'maxOutputDbuv') ||
            ((model.family === 'broadband' || model.family === 'programmable') &&
              relevantSamples.length >= 2 &&
              model.rfSpecs.multichannelBackoffFormula !== 'datasheet_table'));

        rules.push({
          id: `equip_max_output_${node.id}`,
          layer: 'equipment_operation',
          titleCa: `Nivell màxim de sortida · ${model.nameCa}`,
          status: outputDiag
            ? 'no_compleix'
            : roundedOut <= roundedLimitOut
              ? 'compleix'
              : 'no_compleix',
          measuredValue: maxOut,
          roundedValue: roundedOut,
          limitDisplay: `<= ${roundedLimitOut.toFixed(1)} dBµV`,
          unit: 'dBµV',
          operator: '<=',
          evaluationPointCa: `${model.nameCa} (sortida)`,
          channel: outputDiag?.channel ?? effectiveChannel,
          sourceCitation: model.provenance[0]?.documentCode ?? 'Fitxa tècnica del fabricant',
          causeCa: outputDiag?.messageCa,
          isDidacticEstimate: isDidactic || undefined,
        });
      }
    }
  }

  // =========================================================================
  // LAYER 3: ict_regulation (Regles declaratives de reglas/perfil-ict.yaml)
  // =========================================================================
  const broadbandNodes = getBroadbandNodes(project, catalogMap);
  const usesBroadbandOrCentral = broadbandNodes.length > 0;
  const activeHeadendChannels = headendSamples.filter((s) => s.levelDbuv !== null);
  const { tilt: computedTilt, natureCount } = computeNatureTilt(
    headendSamples,
    scenario.plannedEqualizationTiltDb,
  );
  const { tilt: flatTilt } = computeNatureTilt(headendSamples, undefined);

  for (const ruleDef of activeProfile.rules) {
    const citation = `${ruleDef.source} · ${ruleDef.section}`;
    const limitDisplay = formatLimitDisplay(ruleDef);
    const evalPointLabel =
      ruleDef.evaluationPoint === 'headend_output' ? 'Sortida de capçalera' : "Presa d'usuari";

    switch (ruleDef.id) {
      case 'headend_max_level_digital': {
        if (!headendPoint || activeHeadendChannels.length === 0) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_avaluable',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: 'No hi ha canals digitals mesurats a la sortida de capçalera.',
          });
          break;
        }
        const maxLevel = Math.max(...activeHeadendChannels.map((c) => c.levelDbuv as number));
        const rounded = roundToStep(maxLevel, step);
        const limit = ruleDef.value ?? 113.0;
        const pass = rounded <= limit;
        rules.push({
          id: ruleDef.id,
          layer: 'ict_regulation',
          titleCa: ruleDef.titleCa,
          status: pass ? 'compleix' : 'no_compleix',
          measuredValue: maxLevel,
          roundedValue: rounded,
          limitDisplay,
          unit: ruleDef.unit,
          operator: ruleDef.operator,
          evaluationPointCa: evalPointLabel,
          sourceCitation: citation,
          causeCa: pass
            ? undefined
            : `El nivell màxim digital (${rounded.toFixed(1)} dBµV) supera el límit ICT de ${limit.toFixed(1)} dBµV.`,
        });
        break;
      }

      case 'headend_tilt_general': {
        if (scenario.plannedEqualizationTiltDb && scenario.plannedEqualizationTiltDb > 0) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: "S'aplica la regla d'equalització per disseny (headend_tilt_ecualization).",
          });
          break;
        }
        if (resolvedMuxes.length < 2) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
          break;
        }
        if (flatTilt === null || natureCount < 2) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_avaluable',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: 'Calen almenys 2 canals de la mateixa naturalesa actius a sortida de capçalera.',
          });
          break;
        }
        const rounded = roundToStep(flatTilt, step);
        const limit = ruleDef.value ?? 3.0;
        const pass = rounded <= limit;
        rules.push({
          id: ruleDef.id,
          layer: 'ict_regulation',
          titleCa: ruleDef.titleCa,
          status: pass ? 'compleix' : 'no_compleix',
          measuredValue: flatTilt,
          roundedValue: rounded,
          limitDisplay,
          unit: ruleDef.unit,
          operator: ruleDef.operator,
          evaluationPointCa: evalPointLabel,
          sourceCitation: citation,
          causeCa: pass
            ? undefined
            : `Desnivell entre canals (${rounded.toFixed(1)} dB) superior a ${limit.toFixed(1)} dB.`,
        });
        break;
      }

      case 'headend_tilt_ecualization': {
        if (!scenario.plannedEqualizationTiltDb || scenario.plannedEqualizationTiltDb <= 0) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
          break;
        }
        if (computedTilt === null || natureCount < 2) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_avaluable',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: 'Calen almenys 2 canals actius a la sortida per avaluar la corba d’equalització.',
          });
          break;
        }
        const rounded = roundToStep(computedTilt, step);
        const limit = ruleDef.value ?? 3.0;
        const pass = rounded <= limit;
        rules.push({
          id: ruleDef.id,
          layer: 'ict_regulation',
          titleCa: ruleDef.titleCa,
          status: pass ? 'compleix' : 'no_compleix',
          measuredValue: computedTilt,
          roundedValue: rounded,
          limitDisplay,
          unit: ruleDef.unit,
          operator: ruleDef.operator,
          evaluationPointCa: evalPointLabel,
          sourceCitation: citation,
          causeCa: pass
            ? undefined
            : `Desviació sobre l'equalització prevista (${rounded.toFixed(1)} dB) superior a ${limit.toFixed(1)} dB.`,
        });
        break;
      }

      case 'broadband_outlet_limit_general': {
        if (!usesBroadbandOrCentral) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: scenario.totalOutletsServed,
            roundedValue: scenario.totalOutletsServed,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
          break;
        }
        if (scenario.totalOutletsServed < 30) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'compleix',
            measuredValue: scenario.totalOutletsServed,
            roundedValue: scenario.totalOutletsServed,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
        } else {
          // Superseded by the >= 30 outlets exception rules
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: scenario.totalOutletsServed,
            roundedValue: scenario.totalOutletsServed,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: "Supera 29 preses; s'apliquen els requisits d'excepció per a ≥ 30 preses.",
          });
        }
        break;
      }

      case 'broadband_tilt_exception_30_plus': {
        if (!usesBroadbandOrCentral || scenario.totalOutletsServed < 30) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
          break;
        }
        const tiltToCheck = scenario.plannedEqualizationTiltDb ? computedTilt : flatTilt;
        if (tiltToCheck === null || natureCount < 2) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_avaluable',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: 'Calen almenys 2 canals actius per comprovar el desnivell estricte < 3 dB.',
          });
          break;
        }
        const rounded = roundToStep(tiltToCheck, step);
        const limit = ruleDef.value ?? 3.0;
        // STRICT < 3.0 dB per RD 346/2011 ap. 4.3 exception
        const pass = rounded < limit;
        rules.push({
          id: ruleDef.id,
          layer: 'ict_regulation',
          titleCa: ruleDef.titleCa,
          status: pass ? 'compleix' : 'no_compleix',
          measuredValue: tiltToCheck,
          roundedValue: rounded,
          limitDisplay,
          unit: ruleDef.unit,
          operator: ruleDef.operator,
          evaluationPointCa: evalPointLabel,
          sourceCitation: citation,
          causeCa: pass
            ? undefined
            : `En banda ampla amb ≥ 30 preses, el desnivell (${rounded.toFixed(1)} dB) ha de ser estrictament < ${limit.toFixed(1)} dB.`,
        });
        break;
      }

      case 'broadband_doc_guarantee_30_plus': {
        if (!usesBroadbandOrCentral || scenario.totalOutletsServed < 30) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_aplica',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
          break;
        }
        const allGuaranteed = broadbandNodes.every(
          (n) => catalogMap[n.modelId]?.rfSpecs.guaranteesUnder3DbOver30Outlets === true,
        );
        rules.push({
          id: ruleDef.id,
          layer: 'ict_regulation',
          titleCa: ruleDef.titleCa,
          status: allGuaranteed ? 'compleix' : 'no_avaluable',
          measuredValue: allGuaranteed ? 1 : 0,
          roundedValue: allGuaranteed ? 1 : 0,
          limitDisplay,
          unit: ruleDef.unit,
          operator: ruleDef.operator,
          evaluationPointCa: evalPointLabel,
          sourceCitation: citation,
          causeCa: allGuaranteed
            ? undefined
            : "Falta evidència documental del fabricant en catàleg (guaranteesUnder3DbOver30Outlets) per a ≥ 30 preses.",
        });
        break;
      }

      case 'outlet_level_cofdm_tv': {
        if (
          !scenario.outletLossProfiles ||
          scenario.outletLossProfiles.length === 0 ||
          simulation.outletEstimates.length === 0
        ) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_avaluable',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
            causeCa: "L'escenari no proporciona atenuacions de xarxa fins a preses d'usuari.",
          });
          break;
        }

        const minAllowed = ruleDef.min ?? 47.0;
        const maxAllowed = ruleDef.max ?? 70.0;
        const allOutletsCoverage =
          simulation.outletEstimates.length > 1
            ? ` (cobreix: ${simulation.outletEstimates.map((o) => o.labelCa).join(' i ')})`
            : '';
        const allViolations: string[] = [];
        let worstViolation:
          | { outletLabel: string; channel: number; muxId: string; raw: number | null; rounded: number | null; margin: number }
          | null = null;
        let tightestPass:
          | { outletLabel: string; channel: number; muxId: string; raw: number; rounded: number; margin: number }
          | null = null;

        for (const outlet of simulation.outletEstimates) {
          for (const sample of outlet.channels) {
            if (sample.nature !== 'COFDM-TV' && sample.nature !== 'COFDM-256QAM-TV') continue;
            if (sample.levelDbuv === null) {
              allViolations.push(`sense senyal C${sample.channel} a ${outlet.labelCa}`);
              if (!worstViolation || worstViolation.raw !== null) {
                worstViolation = {
                  outletLabel: outlet.labelCa,
                  channel: sample.channel,
                  muxId: sample.muxId,
                  raw: null,
                  rounded: null,
                  margin: Infinity,
                };
              }
              continue;
            }
            const rounded = roundToStep(sample.levelDbuv, step);
            if (rounded < minAllowed || rounded > maxAllowed) {
              const dist = rounded < minAllowed ? minAllowed - rounded : rounded - maxAllowed;
              allViolations.push(
                `${sample.muxId} C${sample.channel} (${rounded.toFixed(1)} dBµV a ${outlet.labelCa})`,
              );
              if (!worstViolation || (worstViolation.raw !== null && dist > worstViolation.margin)) {
                worstViolation = {
                  outletLabel: outlet.labelCa,
                  channel: sample.channel,
                  muxId: sample.muxId,
                  raw: sample.levelDbuv,
                  rounded,
                  margin: dist,
                };
              }
            } else {
              const margin = Math.min(rounded - minAllowed, maxAllowed - rounded);
              if (!tightestPass || margin < tightestPass.margin) {
                tightestPass = {
                  outletLabel: outlet.labelCa,
                  channel: sample.channel,
                  muxId: sample.muxId,
                  raw: sample.levelDbuv,
                  rounded,
                  margin,
                };
              }
            }
          }
        }

        if (worstViolation) {
          const baseCause =
            worstViolation.rounded === null
              ? `Sense senyal al canal ${worstViolation.channel} a ${worstViolation.outletLabel}.`
              : `Nivell en presa fora de rang (${worstViolation.rounded.toFixed(1)} dBµV fora de ${minAllowed}–${maxAllowed} dBµV) a ${worstViolation.outletLabel}.`;
          const extraNote =
            allViolations.length > 1
              ? ` També fora de marge: ${allViolations.slice(0, 4).join('; ')}.`
              : '';
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_compleix',
            measuredValue: worstViolation.raw,
            roundedValue: worstViolation.rounded,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: `${worstViolation.outletLabel}${allOutletsCoverage}`,
            channel: worstViolation.channel,
            muxId: worstViolation.muxId,
            sourceCitation: citation,
            causeCa: `${baseCause}${extraNote}`,
          });
        } else if (tightestPass) {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'compleix',
            measuredValue: tightestPass.raw,
            roundedValue: tightestPass.rounded,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: `${tightestPass.outletLabel}${allOutletsCoverage}`,
            channel: tightestPass.channel,
            muxId: tightestPass.muxId,
            sourceCitation: citation,
          });
        } else {
          rules.push({
            id: ruleDef.id,
            layer: 'ict_regulation',
            titleCa: ruleDef.titleCa,
            status: 'no_avaluable',
            measuredValue: null,
            roundedValue: null,
            limitDisplay,
            unit: ruleDef.unit,
            operator: ruleDef.operator,
            evaluationPointCa: evalPointLabel,
            sourceCitation: citation,
          });
        }
        break;
      }

      default:
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Xarxa de distribució duplicada: han de baixar dos coaxials, el cable 1 amb
  // MATV + SAT1 i el cable 2 amb MATV + SAT2 (RD 346/2011, Anexo I). Es comprova el
  // cablejat i el contingut MATV de tots dos cables; el SAT no és obligatori (no cal
  // haver instal·lat parabòliques) i el simulador no en genera senyal.
  // -------------------------------------------------------------------------
  rules.push(
    evaluateDuplicatedDistribution(
      project,
      catalogMap,
      simulation,
      resolvedMuxes,
      scenario.requiredServices?.satDishes ?? 0,
    ),
  );

  const counts: Record<RuleStatus, number> = {
    compleix: 0,
    no_compleix: 0,
    no_avaluable: 0,
    no_aplica: 0,
  };
  for (const r of rules) {
    counts[r.status] += 1;
  }

  const hasActiveAmplifier = project.nodes.some((n) => {
    const m = catalogMap[n.modelId];
    const fam = m?.family;
    return (
      !m?.rfSpecs.serviceBand &&
      (fam === 'monocanal' || fam === 'broadband' || fam === 'programmable')
    );
  });

  const hasIncompleteMontage =
    hardWiringErrors.length > 0 ||
    simulation.headendOutputPointId === null ||
    !hasActiveAmplifier ||
    simulation.equipmentDiagnostics.some((d) => d.code === 'unpowered');

  const globalApplicablePass =
    counts.no_compleix === 0 && !hasIncompleteMontage && counts.compleix > 0;

  return {
    profileId: activeProfile.id,
    profileVersion: activeProfile.validFrom,
    globalApplicablePass,
    hasIncompleteMontage,
    counts,
    rules,
    unevaluatedQualityParamsCa: activeProfile.unevaluatedInPhase1.map(
      (u) => `${u.parameterCa} (${u.limitDisplay}) — ${u.source}`,
    ),
  };
}
