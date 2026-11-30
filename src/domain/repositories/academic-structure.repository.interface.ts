import type { DepartmentEntity } from '../entities/department.entity';
import type { FacultyEntity } from '../entities/faculty.entity';
import type {
  ResearchGroupEntity,
  ResearchGroupType,
} from '../entities/research-group.entity';

export interface UpdateFacultyRepositoryDto {
  name?: string;
  active?: boolean;
}

export interface CreateDepartmentRepositoryDto {
  name: string;
  facultyId: string;
}

export interface UpdateDepartmentRepositoryDto {
  name?: string;
  facultyId?: string;
  active?: boolean;
}

export interface CreateResearchGroupRepositoryDto {
  name: string;
  type: ResearchGroupType;
  programId: string;
}

export interface UpdateResearchGroupRepositoryDto {
  name?: string;
  type?: ResearchGroupType;
  programId?: string;
  active?: boolean;
}

/** Árbol público de la estructura académica activa, para los selects en cascada. */
export interface AcademicTreeFaculty {
  id: string;
  name: string;
  departments: {
    id: string;
    name: string;
    programs: {
      id: string;
      code: string;
      name: string;
      researchGroups: { id: string; name: string; type: ResearchGroupType }[];
    }[];
  }[];
}

/**
 * Facultades, departamentos y grupos o semilleros (v2.3, F1). Los programas siguen en
 * `ProgramRepository`; aquí solo se consulta si un departamento tiene programas activos.
 */
export interface AcademicStructureRepository {
  findFaculties(onlyActive?: boolean): Promise<FacultyEntity[]>;
  findFacultyById(id: string): Promise<FacultyEntity | null>;
  createFaculty(data: { name: string }): Promise<FacultyEntity>;
  updateFaculty(
    id: string,
    data: UpdateFacultyRepositoryDto,
  ): Promise<FacultyEntity | null>;

  findDepartments(filter: {
    facultyId?: string;
    onlyActive?: boolean;
  }): Promise<DepartmentEntity[]>;
  findDepartmentById(id: string): Promise<DepartmentEntity | null>;
  createDepartment(
    data: CreateDepartmentRepositoryDto,
  ): Promise<DepartmentEntity>;
  updateDepartment(
    id: string,
    data: UpdateDepartmentRepositoryDto,
  ): Promise<DepartmentEntity | null>;

  findResearchGroups(filter: {
    programId?: string;
    onlyActive?: boolean;
  }): Promise<ResearchGroupEntity[]>;
  findResearchGroupById(id: string): Promise<ResearchGroupEntity | null>;
  /** Por nombre exacto sin distinguir mayúsculas (importación por Excel). */
  findResearchGroupByName(
    programId: string,
    name: string,
  ): Promise<ResearchGroupEntity | null>;
  createResearchGroup(
    data: CreateResearchGroupRepositoryDto,
  ): Promise<ResearchGroupEntity>;
  updateResearchGroup(
    id: string,
    data: UpdateResearchGroupRepositoryDto,
  ): Promise<ResearchGroupEntity | null>;

  hasActiveDepartments(facultyId: string): Promise<boolean>;
  hasActivePrograms(departmentId: string): Promise<boolean>;
  hasActiveResearchGroups(programId: string): Promise<boolean>;

  findTree(): Promise<AcademicTreeFaculty[]>;
}
