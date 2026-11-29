export const RESEARCH_GROUP_TYPES = [
  'GRUPO_INVESTIGACION',
  'SEMILLERO',
] as const;
export type ResearchGroupType = (typeof RESEARCH_GROUP_TYPES)[number];

/**
 * Grupo de investigación o semillero de un programa (v2.3, F1): último nivel de la estructura
 * académica (Facultad → Departamento → Programa → Grupo o Semillero). La persona elige el suyo
 * del catálogo de su programa (RF3, RF11, RF13).
 */
export class ResearchGroupEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly type: ResearchGroupType,
    public readonly programId: string,
    public readonly active: boolean = true,
  ) {}
}
