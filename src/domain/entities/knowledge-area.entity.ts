/**
 * Área de conocimiento (v2.3, F2) con la clasificación OCDE: un área (sin padre) o una subárea
 * (con `parentId`). Los proyectos se asocian a una o varias (RF5, RF12).
 */
export class KnowledgeAreaEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly parentId: string | null = null,
    public readonly active: boolean = true,
  ) {}
}
