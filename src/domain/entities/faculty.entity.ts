/** Facultad de la universidad (v2.3, F1): primer nivel de la estructura académica (RF12). */
export class FacultyEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly active: boolean = true,
  ) {}
}
