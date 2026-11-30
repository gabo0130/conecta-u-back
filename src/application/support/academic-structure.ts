import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { DepartmentEntity } from '../../domain/entities/department.entity';
import type { FacultyEntity } from '../../domain/entities/faculty.entity';
import type { ResearchGroupEntity } from '../../domain/entities/research-group.entity';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';

/**
 * Reglas comunes de la estructura académica (v2.3, F1): cada nivel cuelga de un superior activo y
 * no se desactiva un nivel con hijos activos, para no dejar programas o semilleros huérfanos.
 */
export async function findActiveFacultyOrFail(
  repository: AcademicStructureRepository,
  id: string,
): Promise<FacultyEntity> {
  const faculty = await repository.findFacultyById(id);
  if (!faculty || !faculty.active) {
    throw new NotFoundException({ message: 'Facultad no encontrada' });
  }
  return faculty;
}

export async function findActiveDepartmentOrFail(
  repository: AcademicStructureRepository,
  id: string,
): Promise<DepartmentEntity> {
  const department = await repository.findDepartmentById(id);
  if (!department || !department.active) {
    throw new NotFoundException({ message: 'Departamento no encontrado' });
  }
  return department;
}

/** Error de desactivación con hijos activos: 409 con un mensaje que dice qué hacer. */
export function activeChildrenConflict(level: string, children: string) {
  return new ConflictException({
    message: `No se puede desactivar ${level}: tiene ${children}. Desactívalos o muévelos primero.`,
  });
}

export const RESEARCH_GROUP_OUTSIDE_PROGRAM =
  'El semillero o grupo no pertenece al programa de la persona';

/**
 * Semillero o grupo de una persona, elegido del catálogo de su programa (RF3, RF11, RF13).
 * Devuelve los campos a guardar: el id y el nombre (que se conserva como texto para mostrarlo en
 * reportes y recomendaciones). `undefined` = no se toca; `null` = se quita.
 */
export async function resolveResearchGroup(
  repository: AcademicStructureRepository,
  programId: string,
  researchGroupId: string | null | undefined,
): Promise<
  { researchGroupId: string | null; researchGroup: string | null } | undefined
> {
  if (researchGroupId === undefined) return undefined;
  if (researchGroupId === null) {
    return { researchGroupId: null, researchGroup: null };
  }
  const group: ResearchGroupEntity | null =
    await repository.findResearchGroupById(researchGroupId);
  if (!group || !group.active) {
    throw new NotFoundException({
      message: 'Semillero o grupo no encontrado',
    });
  }
  if (group.programId !== programId) {
    throw new UnprocessableEntityException({
      message: RESEARCH_GROUP_OUTSIDE_PROGRAM,
    });
  }
  return { researchGroupId: group.id, researchGroup: group.name };
}

/**
 * Campos del semillero al actualizar una persona: el elegido o, si cambia de programa sin elegir
 * otro, se quita el anterior (pertenecía al programa viejo).
 */
export async function researchGroupChange(
  repository: AcademicStructureRepository,
  current: { programId: string; researchGroupId: string | null },
  next: { programId?: string; researchGroupId?: string | null },
): Promise<
  { researchGroupId: string | null; researchGroup: string | null } | undefined
> {
  const programId = next.programId ?? current.programId;
  const chosen = await resolveResearchGroup(
    repository,
    programId,
    next.researchGroupId,
  );
  if (chosen) return chosen;
  const programChanged =
    next.programId !== undefined && next.programId !== current.programId;
  if (programChanged && current.researchGroupId !== null) {
    return { researchGroupId: null, researchGroup: null };
  }
  return undefined;
}
