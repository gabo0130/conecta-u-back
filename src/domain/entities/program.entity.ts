export class ProgramEntity {
  constructor(
    public readonly id: string,
    public readonly code: string,
    public readonly name: string,
    /** En desuso desde v2.3 (F1): la facultad sale del departamento. Se conserva el dato. */
    public readonly faculty: string | null = null,
    public readonly active: boolean = true,
    /** v2.3 (F1): departamento al que pertenece; obligatorio en los programas nuevos. */
    public readonly departmentId: string | null = null,
  ) {}
}
