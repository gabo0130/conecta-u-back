import { IsBoolean, IsUUID } from 'class-validator';
import { IsOptionalNonNull } from './validators/is-optional-non-null.decorator';
import { IsRequiredText } from './validators/text.decorators';
import { PROGRAM_NAME_LENGTH } from '../../domain/entities/field-limits';

export class UpdateProgramDto {
  @IsOptionalNonNull()
  @IsRequiredText(PROGRAM_NAME_LENGTH)
  name?: string;

  @IsOptionalNonNull()
  @IsUUID('all', { message: 'departmentId no es válido' })
  departmentId?: string;

  @IsOptionalNonNull()
  @IsBoolean()
  active?: boolean;
}
