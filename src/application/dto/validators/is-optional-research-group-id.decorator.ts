import { applyDecorators } from '@nestjs/common';
import { IsOptional, IsUUID } from 'class-validator';

/**
 * v2.3 (F1): semillero o grupo elegido del catálogo del programa de la persona. Opcional;
 * `null` lo quita. Reemplaza al texto libre `researchGroup`.
 */
export function IsOptionalResearchGroupId() {
  return applyDecorators(
    IsOptional(),
    IsUUID('all', { message: 'researchGroupId no es válido' }),
  );
}
