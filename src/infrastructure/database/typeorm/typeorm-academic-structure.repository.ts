import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DepartmentEntity } from '../../../domain/entities/department.entity';
import { FacultyEntity } from '../../../domain/entities/faculty.entity';
import { ResearchGroupEntity } from '../../../domain/entities/research-group.entity';
import type {
  AcademicStructureRepository,
  AcademicTreeFaculty,
  CreateDepartmentRepositoryDto,
  CreateResearchGroupRepositoryDto,
  UpdateDepartmentRepositoryDto,
  UpdateFacultyRepositoryDto,
  UpdateResearchGroupRepositoryDto,
} from '../../../domain/repositories/academic-structure.repository.interface';
import { pickDefined } from '../../../shared/utils/pick-defined';
import { DepartmentOrmEntity } from './department.orm-entity';
import { FacultyOrmEntity } from './faculty.orm-entity';
import { ProgramOrmEntity } from './program.orm-entity';
import { ResearchGroupOrmEntity } from './research-group.orm-entity';

@Injectable()
export class TypeOrmAcademicStructureRepository implements AcademicStructureRepository {
  constructor(
    @InjectRepository(FacultyOrmEntity)
    private readonly faculties: Repository<FacultyOrmEntity>,
    @InjectRepository(DepartmentOrmEntity)
    private readonly departments: Repository<DepartmentOrmEntity>,
    @InjectRepository(ProgramOrmEntity)
    private readonly programs: Repository<ProgramOrmEntity>,
    @InjectRepository(ResearchGroupOrmEntity)
    private readonly researchGroups: Repository<ResearchGroupOrmEntity>,
  ) {}

  async findFaculties(onlyActive = true): Promise<FacultyEntity[]> {
    const rows = await this.faculties.find({
      where: onlyActive ? { active: true } : {},
      order: { name: 'ASC' },
    });
    return rows.map(toFaculty);
  }

  async findFacultyById(id: string): Promise<FacultyEntity | null> {
    const row = await this.faculties.findOne({ where: { id } });
    return row ? toFaculty(row) : null;
  }

  async createFaculty(data: { name: string }): Promise<FacultyEntity> {
    return toFaculty(await this.faculties.save(this.faculties.create(data)));
  }

  async updateFaculty(
    id: string,
    data: UpdateFacultyRepositoryDto,
  ): Promise<FacultyEntity | null> {
    const row = await this.faculties.findOne({ where: { id } });
    if (!row) return null;
    const saved = await this.faculties.save(
      this.faculties.merge(row, pickDefined(data)),
    );
    return toFaculty(saved);
  }

  async findDepartments({
    facultyId,
    onlyActive = true,
  }: {
    facultyId?: string;
    onlyActive?: boolean;
  }): Promise<DepartmentEntity[]> {
    const rows = await this.departments.find({
      where: {
        ...(facultyId ? { facultyId } : {}),
        ...(onlyActive ? { active: true } : {}),
      },
      order: { name: 'ASC' },
    });
    return rows.map(toDepartment);
  }

  async findDepartmentById(id: string): Promise<DepartmentEntity | null> {
    const row = await this.departments.findOne({ where: { id } });
    return row ? toDepartment(row) : null;
  }

  async createDepartment(
    data: CreateDepartmentRepositoryDto,
  ): Promise<DepartmentEntity> {
    return toDepartment(
      await this.departments.save(this.departments.create(data)),
    );
  }

  async updateDepartment(
    id: string,
    data: UpdateDepartmentRepositoryDto,
  ): Promise<DepartmentEntity | null> {
    const row = await this.departments.findOne({ where: { id } });
    if (!row) return null;
    const saved = await this.departments.save(
      this.departments.merge(row, pickDefined(data)),
    );
    return toDepartment(saved);
  }

  async findResearchGroups({
    programId,
    onlyActive = true,
  }: {
    programId?: string;
    onlyActive?: boolean;
  }): Promise<ResearchGroupEntity[]> {
    const rows = await this.researchGroups.find({
      where: {
        ...(programId ? { programId } : {}),
        ...(onlyActive ? { active: true } : {}),
      },
      order: { name: 'ASC' },
    });
    return rows.map(toResearchGroup);
  }

  async findResearchGroupById(id: string): Promise<ResearchGroupEntity | null> {
    const row = await this.researchGroups.findOne({ where: { id } });
    return row ? toResearchGroup(row) : null;
  }

  async findResearchGroupByName(
    programId: string,
    name: string,
  ): Promise<ResearchGroupEntity | null> {
    const row = await this.researchGroups
      .createQueryBuilder('g')
      .where('g.programId = :programId', { programId })
      .andWhere('LOWER(g.name) = LOWER(:name)', { name: name.trim() })
      .getOne();
    return row ? toResearchGroup(row) : null;
  }

  async createResearchGroup(
    data: CreateResearchGroupRepositoryDto,
  ): Promise<ResearchGroupEntity> {
    return toResearchGroup(
      await this.researchGroups.save(this.researchGroups.create(data)),
    );
  }

  async updateResearchGroup(
    id: string,
    data: UpdateResearchGroupRepositoryDto,
  ): Promise<ResearchGroupEntity | null> {
    const row = await this.researchGroups.findOne({ where: { id } });
    if (!row) return null;
    const saved = await this.researchGroups.save(
      this.researchGroups.merge(row, pickDefined(data)),
    );
    return toResearchGroup(saved);
  }

  hasActiveDepartments(facultyId: string): Promise<boolean> {
    return this.departments.exists({ where: { facultyId, active: true } });
  }

  hasActivePrograms(departmentId: string): Promise<boolean> {
    return this.programs.exists({ where: { departmentId, active: true } });
  }

  hasActiveResearchGroups(programId: string): Promise<boolean> {
    return this.researchGroups.exists({ where: { programId, active: true } });
  }

  async findTree(): Promise<AcademicTreeFaculty[]> {
    const [faculties, departments, programs, groups] = await Promise.all([
      this.faculties.find({ where: { active: true }, order: { name: 'ASC' } }),
      this.departments.find({
        where: { active: true },
        order: { name: 'ASC' },
      }),
      this.programs.find({ where: { active: true }, order: { name: 'ASC' } }),
      this.researchGroups.find({
        where: { active: true },
        order: { name: 'ASC' },
      }),
    ]);
    return faculties.map((faculty) => ({
      id: faculty.id,
      name: faculty.name,
      departments: departments
        .filter((department) => department.facultyId === faculty.id)
        .map((department) => ({
          id: department.id,
          name: department.name,
          programs: programs
            .filter((program) => program.departmentId === department.id)
            .map((program) => ({
              id: program.id,
              code: program.code,
              name: program.name,
              researchGroups: groups
                .filter((group) => group.programId === program.id)
                .map(({ id, name, type }) => ({ id, name, type })),
            })),
        })),
    }));
  }
}

const toFaculty = (row: FacultyOrmEntity) =>
  new FacultyEntity(row.id, row.name, row.active);

const toDepartment = (row: DepartmentOrmEntity) =>
  new DepartmentEntity(row.id, row.name, row.facultyId, row.active);

const toResearchGroup = (row: ResearchGroupOrmEntity) =>
  new ResearchGroupEntity(
    row.id,
    row.name,
    row.type,
    row.programId,
    row.active,
  );
