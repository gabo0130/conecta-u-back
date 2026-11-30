import {
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { KnowledgeAreaRepository } from '../../domain/repositories/knowledge-area.repository.interface';
import { KNOWLEDGE_AREA_REPOSITORY } from '../../shared/interfaces/tokens';
import {
  CreateKnowledgeAreaDto,
  UpdateKnowledgeAreaDto,
} from '../dto/knowledge-area.dto';
import { activeChildrenConflict } from '../support/academic-structure';

const PARENT_MUST_BE_AREA =
  'El área padre debe ser un área principal (las subáreas no tienen subáreas)';

/**
 * v2.3 (F2, RF12): catálogo de áreas de conocimiento con dos niveles (área y subárea, OCDE).
 * Un área con subáreas activas no se desactiva.
 */
@Injectable()
export class ManageKnowledgeAreasUseCase {
  constructor(
    @Inject(KNOWLEDGE_AREA_REPOSITORY)
    private readonly repository: KnowledgeAreaRepository,
  ) {}

  async list(onlyActive: boolean) {
    return { knowledgeAreas: await this.repository.findAll(onlyActive) };
  }

  async create(data: CreateKnowledgeAreaDto) {
    const parentId = data.parentId ?? null;
    if (parentId) await this.assertValidParent(parentId);
    return this.repository.create({ name: data.name, parentId });
  }

  async update(id: string, data: UpdateKnowledgeAreaDto) {
    const current = await this.repository.findById(id);
    if (!current)
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    if (data.parentId) {
      if (data.parentId === id) {
        throw new UnprocessableEntityException({
          message: PARENT_MUST_BE_AREA,
        });
      }
      if (await this.repository.hasActiveChildren(id)) {
        throw new UnprocessableEntityException({
          message: 'Un área con subáreas no puede pasar a ser subárea',
        });
      }
      await this.assertValidParent(data.parentId);
    }
    if (
      data.active === false &&
      (await this.repository.hasActiveChildren(id))
    ) {
      throw activeChildrenConflict('el área', 'subáreas activas');
    }
    const area = await this.repository.update(id, data);
    if (!area)
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    return area;
  }

  private async assertValidParent(parentId: string): Promise<void> {
    const parent = await this.repository.findById(parentId);
    if (!parent || !parent.active) {
      throw new NotFoundException({ message: 'Área padre no encontrada' });
    }
    if (parent.parentId !== null) {
      throw new UnprocessableEntityException({ message: PARENT_MUST_BE_AREA });
    }
  }
}
