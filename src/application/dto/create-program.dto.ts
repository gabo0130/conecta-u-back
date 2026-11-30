import { IsUUID } from 'class-validator';
import { IsRequiredText } from './validators/text.decorators';
import {
  PROGRAM_CODE_LENGTH,
  PROGRAM_NAME_LENGTH,
} from '../../domain/entities/field-limits';

export class CreateProgramDto {
  @IsRequiredText(PROGRAM_CODE_LENGTH)
  code: string;

  @IsRequiredText(PROGRAM_NAME_LENGTH)
  name: string;

  /** v2.3 (F1): el programa pertenece a un departamento (y por él, a una facultad). */
  @IsUUID('all', { message: 'departmentId no es válido' })
  departmentId: string;
}
