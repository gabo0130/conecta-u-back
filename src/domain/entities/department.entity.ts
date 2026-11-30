/** Departamento de una facultad (v2.3, F1); agrupa programas (RF12). */
export class DepartmentEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly facultyId: string,
    public readonly active: boolean = true,
  ) {}
}
