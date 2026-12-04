export interface CurriculumCriterion {
  id: string;
  raId: 'RA2' | 'RA3' | 'RA4' | 'RA5' | 'RA6';
  textCa: string;
}

export interface CurriculumRA {
  id: 'RA2' | 'RA3' | 'RA4' | 'RA5' | 'RA6';
  titleCa: string;
  criteria: CurriculumCriterion[];
}

export const M0237_CURRICULUM: CurriculumRA[] = [
  {
    id: 'RA2',
    titleCa:
      "Configura petites instal·lacions d'infraestructures comunes de telecomunicacions per a habitatges i edificis, determinant els elements que les conformen i seleccionant components i equips.",
    criteria: [
      { id: '2.1', raId: 'RA2', textCa: 'Identifica les especificacions tècniques de la instal·lació.' },
      { id: '2.2', raId: 'RA2', textCa: "Aplica la normativa d'ICT i el REBT en la configuració de la instal·lació." },
      { id: '2.3', raId: 'RA2', textCa: "Utilitza eines informàtiques d'aplicació." },
      { id: '2.4', raId: 'RA2', textCa: 'Calcula els paràmetres dels elements i equips de la instal·lació.' },
      { id: '2.5', raId: 'RA2', textCa: 'Realitza els croquis i esquemes de la instal·lació amb la qualitat requerida.' },
      { id: '2.6', raId: 'RA2', textCa: 'Utilitza la simbologia normalitzada.' },
      { id: '2.7', raId: 'RA2', textCa: 'Selecciona els equips i materials que compleixen les especificacions funcionals, tècniques i normatives.' },
      { id: '2.8', raId: 'RA2', textCa: 'Elabora el pressupost corresponent a la solució adoptada.' },
    ],
  },
  {
    id: 'RA3',
    titleCa:
      "Munta instal·lacions d'infraestructures comunes de telecomunicacions per a habitatges i edificis interpretant-ne la documentació tècnica i aplicant-hi tècniques de muntatge.",
    criteria: [
      { id: '3.1', raId: 'RA3', textCa: "Interpreta la documentació tècnica de la instal·lació (plànols, esquemes, reglamentació, entre d'altres)." },
      { id: '3.5', raId: 'RA3', textCa: "Ubica i fixa els elements de captació de senyals i de l'equip de capçalera." },
      { id: '3.6', raId: 'RA3', textCa: "Estén el cablejat dels sistemes de la instal·lació (televisió, telefonia i comunicació interior, seguretat, entre d'altres)." },
      { id: '3.7', raId: 'RA3', textCa: 'Connecta els equips i elements de la instal·lació.' },
      { id: '3.8', raId: 'RA3', textCa: 'Aplica els criteris de qualitat en les operacions de muntatge.' },
    ],
  },
  {
    id: 'RA4',
    titleCa:
      "Verifica i ajusta els elements de les instal·lacions d'infraestructures comunes de telecomunicacions mesurant-ne els paràmetres significatius i interpretant-ne els resultats.",
    criteria: [
      {
        id: '4.1',
        raId: 'RA4',
        textCa:
          "Descriu les unitats i els paràmetres dels sistemes de la instal·lació (guany de l'antena, d'amplificadors, directivitat, amples de banda, atenuacions, interferències, entre d'altres).",
      },
      { id: '4.4', raId: 'RA4', textCa: 'Realitza les mesures dels paràmetres significatius dels senyals en els sistemes de la instal·lació.' },
      { id: '4.5', raId: 'RA4', textCa: 'Relaciona els paràmetres mesurats amb els característics de la instal·lació.' },
      { id: '4.6', raId: 'RA4', textCa: 'Realitza proves funcionals i ajustos.' },
    ],
  },
  {
    id: 'RA5',
    titleCa:
      "Localitza avaries i disfuncions en equips i instal·lacions d'infraestructures comunes de telecomunicacions, aplicant tècniques de detecció i relacionant la disfunció amb la causa que la produeix.",
    criteria: [
      { id: '5.1', raId: 'RA5', textCa: 'Realitza les mesures dels paràmetres de funcionament, utilitzant els mitjans, equips i instruments específics.' },
      { id: '5.2', raId: 'RA5', textCa: "Opera amb les eines i instruments adequats per a la diagnosi d'avaries." },
      { id: '5.3', raId: 'RA5', textCa: "Identifica els símptomes d'avaries o disfuncions." },
      { id: '5.4', raId: 'RA5', textCa: "Planteja hipòtesi de les possibles causes de l'avaria i la seva repercussió en la instal·lació." },
      { id: '5.5', raId: 'RA5', textCa: 'Localitza el subsistema, equip o element responsable de la disfunció.' },
      { id: '5.6', raId: 'RA5', textCa: 'Opera amb autonomia en les activitats proposades.' },
    ],
  },
  {
    id: 'RA6',
    titleCa:
      'Repara instal·lacions d\'infraestructures de telecomunicacions aplicant tècniques de correcció de disfuncions i, si escau, de substitució de components tenint en compte les recomanacions dels fabricants.',
    criteria: [
      { id: '6.1', raId: 'RA6', textCa: "Elabora la seqüència d'intervenció per a la reparació de l'avaria." },
      { id: '6.2', raId: 'RA6', textCa: "Recupera o, si escau, substitueix els components causants de l'avaria." },
      { id: '6.3', raId: 'RA6', textCa: 'Verifica la compatibilitat del nou element instal·lat.' },
      { id: '6.4', raId: 'RA6', textCa: "Restableix les condicions de funcionament normal de l'equip o de la instal·lació." },
      { id: '6.5', raId: 'RA6', textCa: 'Realitza les intervencions de manteniment amb la qualitat requerida.' },
      { id: '6.6', raId: 'RA6', textCa: 'Opera amb autonomia en les activitats proposades.' },
      { id: '6.7', raId: 'RA6', textCa: 'Elabora un informe-memòria de les activitats desenvolupades, els procediments utilitzats i resultats obtinguts.' },
    ],
  },
];

export const M0237_CRITERIA_MAP: Record<string, CurriculumCriterion> = Object.fromEntries(
  M0237_CURRICULUM.flatMap((ra) => ra.criteria.map((c) => [c.id, c])),
);
