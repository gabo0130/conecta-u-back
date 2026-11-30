import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ManageKnowledgeAreasUseCase } from './knowledge-areas.use-case';
import { KnowledgeAreaEntity } from '../../domain/entities/knowledge-area.entity';
import type { KnowledgeAreaRepository } from '../../domain/repositories/knowledge-area.repository.interface';
import { createMock } from '../../testing/test-doubles.testing';

describe('ManageKnowledgeAreasUseCase (v2.3 F2)', () => {
  const repository = createMock<KnowledgeAreaRepository>();
  const useCase = new ManageKnowledgeAreasUseCase(repository);
  const area = new KnowledgeAreaEntity('area-1', 'Ingeniería y tecnología');
  const subarea = new KnowledgeAreaEntity(
    'area-2',
    'Ingeniería civil',
    'area-1',
  );

  beforeEach(() => {
    jest.clearAllMocks();
    repository.hasActiveChildren.mockResolvedValue(false);
  });

  it('creates a main area and a subarea under a main area', async () => {
    await useCase.create({ name: 'Humanidades' });
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Humanidades',
      parentId: null,
    });

    repository.findById.mockResolvedValue(area);
    await useCase.create({ name: 'Nanotecnología', parentId: 'area-1' });
    expect(repository.create).toHaveBeenLastCalledWith({
      name: 'Nanotecnología',
      parentId: 'area-1',
    });
  });

  it('keeps two levels: a subarea cannot be a parent', async () => {
    repository.findById.mockResolvedValue(subarea);

    await expect(
      useCase.create({ name: 'Otra', parentId: 'area-2' }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('rejects a missing parent', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      useCase.create({ name: 'Otra', parentId: 'area-9' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not deactivate an area with active subareas', async () => {
    repository.findById.mockResolvedValue(area);
    repository.hasActiveChildren.mockResolvedValue(true);

    await expect(
      useCase.update('area-1', { active: false }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not turn an area with subareas into a subarea', async () => {
    repository.findById.mockResolvedValue(area);
    repository.hasActiveChildren.mockResolvedValue(true);

    await expect(
      useCase.update('area-1', { parentId: 'area-3' }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('lists active areas for the project form', async () => {
    repository.findAll.mockResolvedValue([area, subarea]);

    await expect(useCase.list(true)).resolves.toEqual({
      knowledgeAreas: [area, subarea],
    });
    expect(repository.findAll).toHaveBeenCalledWith(true);
  });
});
