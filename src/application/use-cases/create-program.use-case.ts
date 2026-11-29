import { Inject, Injectable } from '@nestjs/common';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import {
  ACADEMIC_STRUCTURE_REPOSITORY,
  PROGRAM_REPOSITORY,
} from '../../shared/interfaces/tokens';
import { CreateProgramDto } from '../dto/create-program.dto';
import { findActiveDepartmentOrFail } from '../support/academic-structure';

/** ADMIN: crea un programa académico en un departamento activo (RF12, v2.3 F1). */
@Injectable()
export class CreateProgramUseCase {
  constructor(
    @Inject(PROGRAM_REPOSITORY)
    private readonly programRepository: ProgramRepository,
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly academicStructure: AcademicStructureRepository,
  ) {}

  async execute(data: CreateProgramDto) {
    await findActiveDepartmentOrFail(this.academicStructure, data.departmentId);
    return this.programRepository.create({
      code: data.code,
      name: data.name,
      departmentId: data.departmentId,
    });
  }
}
