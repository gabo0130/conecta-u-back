import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import {
  ACADEMIC_STRUCTURE_REPOSITORY,
  PROGRAM_REPOSITORY,
} from '../../shared/interfaces/tokens';
import { UpdateProgramDto } from '../dto/update-program.dto';
import {
  activeChildrenConflict,
  findActiveDepartmentOrFail,
} from '../support/academic-structure';

/**
 * ADMIN: edita, mueve de departamento o activa/desactiva un programa académico (RF12). Un
 * programa con semilleros o grupos activos no se desactiva (v2.3, F1).
 */
@Injectable()
export class UpdateProgramUseCase {
  constructor(
    @Inject(PROGRAM_REPOSITORY)
    private readonly programRepository: ProgramRepository,
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly academicStructure: AcademicStructureRepository,
  ) {}

  async execute(id: string, data: UpdateProgramDto) {
    if (
      data.active === false &&
      (await this.academicStructure.hasActiveResearchGroups(id))
    ) {
      throw activeChildrenConflict(
        'el programa',
        'semilleros o grupos activos',
      );
    }
    if (data.departmentId !== undefined) {
      await findActiveDepartmentOrFail(
        this.academicStructure,
        data.departmentId,
      );
    }
    const program = await this.programRepository.update(id, data);
    if (!program) {
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    }
    return program;
  }
}
