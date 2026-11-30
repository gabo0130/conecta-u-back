import { IsBoolean, IsOptional, IsUUID, ValidateIf } from 'class-validator';
import { KNOWLEDGE_AREA_NAME_LENGTH } from '../../domain/entities/field-limits';
import { IsOptionalNonNull } from './validators/is-optional-non-null.decorator';
import { IsRequiredText } from './validators/text.decorators';

export class CreateKnowledgeAreaDto {
  @IsRequiredText(KNOWLEDGE_AREA_NAME_LENGTH)
  name: string;

  /** Sin padre: área principal; con padre: subárea. */
  @IsOptional()
  @IsUUID('all', { message: 'parentId no es válido' })
  parentId?: string | null;
}

export class UpdateKnowledgeAreaDto {
  @IsOptionalNonNull()
  @IsRequiredText(KNOWLEDGE_AREA_NAME_LENGTH)
  name?: string;

  /** `null` la vuelve área principal. */
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUUID('all', { message: 'parentId no es válido' })
  parentId?: string | null;

  @IsOptionalNonNull()
  @IsBoolean()
  active?: boolean;
}
