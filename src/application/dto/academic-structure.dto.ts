import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';
import {
  DEPARTMENT_NAME_LENGTH,
  FACULTY_NAME_LENGTH,
  RESEARCH_GROUP_NAME_LENGTH,
} from '../../domain/entities/field-limits';
import {
  RESEARCH_GROUP_TYPES,
  type ResearchGroupType,
} from '../../domain/entities/research-group.entity';
import { IsOptionalNonNull } from './validators/is-optional-non-null.decorator';
import { IsRequiredText } from './validators/text.decorators';

const TYPE_MESSAGE = 'type debe ser GRUPO_INVESTIGACION o SEMILLERO';

export class CreateFacultyDto {
  @IsRequiredText(FACULTY_NAME_LENGTH)
  name: string;
}

export class UpdateFacultyDto {
  @IsOptionalNonNull()
  @IsRequiredText(FACULTY_NAME_LENGTH)
  name?: string;

  @IsOptionalNonNull()
  @IsBoolean()
  active?: boolean;
}

export class CreateDepartmentDto {
  @IsRequiredText(DEPARTMENT_NAME_LENGTH)
  name: string;

  @IsUUID('all', { message: 'facultyId no es válido' })
  facultyId: string;
}

export class UpdateDepartmentDto {
  @IsOptionalNonNull()
  @IsRequiredText(DEPARTMENT_NAME_LENGTH)
  name?: string;

  @IsOptionalNonNull()
  @IsUUID('all', { message: 'facultyId no es válido' })
  facultyId?: string;

  @IsOptionalNonNull()
  @IsBoolean()
  active?: boolean;
}

export class CreateResearchGroupDto {
  @IsRequiredText(RESEARCH_GROUP_NAME_LENGTH)
  name: string;

  @IsIn(RESEARCH_GROUP_TYPES, { message: TYPE_MESSAGE })
  type: ResearchGroupType;

  @IsUUID('all', { message: 'programId no es válido' })
  programId: string;
}

export class UpdateResearchGroupDto {
  @IsOptionalNonNull()
  @IsRequiredText(RESEARCH_GROUP_NAME_LENGTH)
  name?: string;

  @IsOptionalNonNull()
  @IsIn(RESEARCH_GROUP_TYPES, { message: TYPE_MESSAGE })
  type?: ResearchGroupType;

  @IsOptionalNonNull()
  @IsUUID('all', { message: 'programId no es válido' })
  programId?: string;

  @IsOptionalNonNull()
  @IsBoolean()
  active?: boolean;
}

/** Filtro por el padre de las listas del catálogo (selects en cascada). */
export class DepartmentsQueryDto {
  @IsOptional()
  @IsUUID('all', { message: 'facultyId no es válido' })
  facultyId?: string;
}

export class ResearchGroupsQueryDto {
  @IsOptional()
  @IsUUID('all', { message: 'programId no es válido' })
  programId?: string;
}
