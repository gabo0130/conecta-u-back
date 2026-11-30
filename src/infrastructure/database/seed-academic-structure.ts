import type { DataSource } from 'typeorm';
import {
  KNOWLEDGE_AREAS,
  NO_DEPARTMENT,
  PROGRAM_DEPARTMENTS,
  RESEARCH_GROUPS,
} from './seed-data/academic-structure';
import { DepartmentOrmEntity } from './typeorm/department.orm-entity';
import { FacultyOrmEntity } from './typeorm/faculty.orm-entity';
import { KnowledgeAreaOrmEntity } from './typeorm/knowledge-area.orm-entity';
import { ProgramOrmEntity } from './typeorm/program.orm-entity';
import { ResearchGroupOrmEntity } from './typeorm/research-group.orm-entity';

export interface SeedProgram {
  code: string;
  name: string;
  faculty: string;
}

export interface AcademicStructureSeed {
  programIdByCode: Map<string, string>;
  /** Id del semillero o grupo `name` del programa `programCode`, si está en el catálogo. */
  researchGroupId(programCode: string, name?: string): string | null;
  knowledgeAreaIdByName: Map<string, string>;
  counters: {
    programs: number;
    researchGroups: number;
    knowledgeAreas: number;
  };
}

/**
 * v2.3 (F1, F2): siembra la estructura académica (facultad → departamento → programa →
 * semillero o grupo) y las áreas de conocimiento OCDE. Idempotente: no duplica ni borra; solo
 * mueve a su departamento real un programa que siga en «Sin departamento».
 */
export async function seedAcademicStructure(
  dataSource: DataSource,
  programs: SeedProgram[],
): Promise<AcademicStructureSeed> {
  const faculties = dataSource.getRepository(FacultyOrmEntity);
  const departments = dataSource.getRepository(DepartmentOrmEntity);
  const programRepository = dataSource.getRepository(ProgramOrmEntity);
  const groups = dataSource.getRepository(ResearchGroupOrmEntity);
  const areas = dataSource.getRepository(KnowledgeAreaOrmEntity);
  const counters = { programs: 0, researchGroups: 0, knowledgeAreas: 0 };

  const facultyIdByName = new Map<string, string>();
  const ensureFaculty = async (name: string) => {
    const known = facultyIdByName.get(name);
    if (known) return known;
    const entity =
      (await faculties.findOne({ where: { name } })) ??
      (await faculties.save(faculties.create({ name })));
    facultyIdByName.set(name, entity.id);
    return entity.id;
  };
  const ensureDepartment = async (facultyId: string, name: string) => {
    const entity =
      (await departments.findOne({ where: { facultyId, name } })) ??
      (await departments.save(departments.create({ facultyId, name })));
    return entity;
  };

  const programIdByCode = new Map<string, string>();
  for (const program of programs) {
    const facultyId = await ensureFaculty(program.faculty);
    const department = await ensureDepartment(
      facultyId,
      PROGRAM_DEPARTMENTS[program.code] ?? NO_DEPARTMENT,
    );
    let entity = await programRepository.findOne({
      where: { code: program.code },
      relations: { department: true },
    });
    if (!entity) {
      entity = await programRepository.save(
        programRepository.create({ ...program, departmentId: department.id }),
      );
      counters.programs++;
    } else if (
      !entity.departmentId ||
      (entity.department?.name === NO_DEPARTMENT &&
        department.name !== NO_DEPARTMENT)
    ) {
      await programRepository.update(entity.id, {
        departmentId: department.id,
      });
    }
    programIdByCode.set(program.code, entity.id);
  }

  const groupIdByKey = new Map<string, string>();
  const keyOf = (programCode: string, name: string) =>
    `${programCode}|${name.toLowerCase()}`;
  for (const group of RESEARCH_GROUPS) {
    const programId = programIdByCode.get(group.programCode);
    if (!programId) continue;
    let entity = await groups.findOne({
      where: { programId, name: group.name },
    });
    if (!entity) {
      entity = await groups.save(
        groups.create({ name: group.name, type: group.type, programId }),
      );
      counters.researchGroups++;
    }
    groupIdByKey.set(keyOf(group.programCode, group.name), entity.id);
  }

  const knowledgeAreaIdByName = new Map<string, string>();
  const ensureArea = async (name: string, parentId: string | null) => {
    let entity = await areas.findOne({ where: { name } });
    if (!entity) {
      entity = await areas.save(areas.create({ name, parentId }));
      counters.knowledgeAreas++;
    }
    knowledgeAreaIdByName.set(name, entity.id);
    return entity.id;
  };
  for (const [area, subareas] of KNOWLEDGE_AREAS) {
    const parentId = await ensureArea(area, null);
    for (const subarea of subareas) await ensureArea(subarea, parentId);
  }

  return {
    programIdByCode,
    researchGroupId: (programCode, name) =>
      name ? (groupIdByKey.get(keyOf(programCode, name)) ?? null) : null,
    knowledgeAreaIdByName,
    counters,
  };
}
