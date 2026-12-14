import type { PracticeScenario } from '../contracts';
import { PRACTICA_01_SCENARIO } from './practica01';

export { PRACTICA_01_SCENARIO } from './practica01';
export { PRACTICA_01_SCENARIO as PRACTICA_01 } from './practica01';
export {
  buildPractica01ReferenceProject,
  buildReferenceProjectForScenario,
  buildPractica01FailingProject,
  buildPractica01IncompleteProject,
} from './practica01Builders';

export const SCENARIOS: PracticeScenario[] = [PRACTICA_01_SCENARIO];

export const SCENARIOS_BY_ID: Record<string, PracticeScenario> = Object.fromEntries(
  SCENARIOS.map((scenario) => [scenario.id, scenario]),
);

export function getScenarioById(id: string): PracticeScenario | undefined {
  return SCENARIOS_BY_ID[id];
}
