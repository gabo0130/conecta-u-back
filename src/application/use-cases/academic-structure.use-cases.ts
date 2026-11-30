import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import {
  ACADEMIC_STRUCTURE_REPOSITORY,
  PROGRAM_REPOSITORY,
} from '../../shared/interfaces/tokens';
import {
  CreateDepartmentDto,
  CreateFacultyDto,
  CreateResearchGroupDto,
  UpdateDepartmentDto,
  UpdateFacultyDto,
  UpdateResearchGroupDto,
} from '../dto/academic-structure.dto';
import {
  activeChildrenConflict,
  findActiveFacultyOrFail,
} from '../support/academic-structure';
import { findProgramOrFail } from '../support/catalog-references';

const NOT_FOUND = 'Recurso no encontrado';

/**
 * v2.3 (F1, RF12): el ADMIN crea, consulta, actualiza y desactiva facultades. Una facultad con
 * departamentos activos no se desactiva.
 */
@Injectable()
export class ManageFacultiesUseCase {
  constructor(
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly repository: AcademicStructureRepository,
  ) {}

  async list(onlyActive: boolean) {
    return { faculties: await this.repository.findFaculties(onlyActive) };
  }

  create(data: CreateFacultyDto) {
    return this.repository.createFaculty({ name: data.name });
  }

  async update(id: string, data: UpdateFacultyDto) {
    if (
      data.active === false &&
      (await this.repository.hasActiveDepartments(id))
    ) {
      throw activeChildrenConflict('la facultad', 'departamentos activos');
    }
    const faculty = await this.repository.updateFaculty(id, data);
    if (!faculty) throw new NotFoundException({ message: NOT_FOUND });
    return faculty;
  }
}

/**
 * v2.3 (F1, RF12): departamentos de una facultad activa. Uno con programas activos no se
 * desactiva; uno de una facultad inactiva no se reactiva.
 */
@Injectable()
export class ManageDepartmentsUseCase {
  constructor(
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly repository: AcademicStructureRepository,
  ) {}

  async list(filter: { facultyId?: string; onlyActive: boolean }) {
    return { departments: await this.repository.findDepartments(filter) };
  }

  async create(data: CreateDepartmentDto) {
    await findActiveFacultyOrFail(this.repository, data.facultyId);
    return this.repository.createDepartment({
      name: data.name,
      facultyId: data.facultyId,
    });
  }

  async update(id: string, data: UpdateDepartmentDto) {
    const current = await this.repository.findDepartmentById(id);
    if (!current) throw new NotFoundException({ message: NOT_FOUND });
    if (
      data.active === false &&
      (await this.repository.hasActivePrograms(id))
    ) {
      throw activeChildrenConflict('el departamento', 'programas activos');
    }
    const facultyId = data.facultyId ?? current.facultyId;
    if (data.facultyId !== undefined || data.active === true) {
      await findActiveFacultyOrFail(this.repository, facultyId);
    }
    const department = await this.repository.updateDepartment(id, data);
    if (!department) throw new NotFoundException({ message: NOT_FOUND });
    return department;
  }
}

/**
 * v2.3 (F1, RF12): grupos de investigación y semilleros de un programa activo. El nombre es
 * único dentro del programa.
 */
@Injectable()
export class ManageResearchGroupsUseCase {
  constructor(
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly repository: AcademicStructureRepository,
    @Inject(PROGRAM_REPOSITORY)
    private readonly programRepository: ProgramRepository,
  ) {}

  async list(filter: { programId?: string; onlyActive: boolean }) {
    return { researchGroups: await this.repository.findResearchGroups(filter) };
  }

  async create(data: CreateResearchGroupDto) {
    await findProgramOrFail(this.programRepository, data.programId);
    return this.repository.createResearchGroup({
      name: data.name,
      type: data.type,
      programId: data.programId,
    });
  }

  async update(id: string, data: UpdateResearchGroupDto) {
    const current = await this.repository.findResearchGroupById(id);
    if (!current) throw new NotFoundException({ message: NOT_FOUND });
    if (data.programId !== undefined || data.active === true) {
      await findProgramOrFail(
        this.programRepository,
        data.programId ?? current.programId,
      );
    }
    const group = await this.repository.updateResearchGroup(id, data);
    if (!group) throw new NotFoundException({ message: NOT_FOUND });
    return group;
  }
}

/** v2.3 (F1): árbol público de la estructura académica activa (selects en cascada). */
@Injectable()
export class GetAcademicStructureUseCase {
  constructor(
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly repository: AcademicStructureRepository,
  ) {}

  async execute() {
    return { faculties: await this.repository.findTree() };
  }
}
