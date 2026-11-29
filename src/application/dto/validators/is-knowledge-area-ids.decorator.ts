import { applyDecorators } from '@nestjs/common';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsUUID,
} from 'class-validator';

export const MAX_PROJECT_KNOWLEDGE_AREAS = 10;

/** v2.3 (F2): una o varias áreas de conocimiento del catálogo, sin repetir. */
export function IsKnowledgeAreaIds() {
  return applyDecorators(
    IsArray({ message: 'knowledgeAreaIds debe ser una lista' }),
    ArrayMinSize(1, { message: 'Elige al menos un área de conocimiento' }),
    ArrayMaxSize(MAX_PROJECT_KNOWLEDGE_AREAS, {
      message: `Elige máximo ${MAX_PROJECT_KNOWLEDGE_AREAS} áreas de conocimiento`,
    }),
    ArrayUnique({ message: 'Hay áreas de conocimiento repetidas' }),
    IsUUID('all', {
      each: true,
      message: 'knowledgeAreaIds tiene un id no válido',
    }),
  );
}
