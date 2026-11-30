import {
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  researchGroupChange,
  resolveResearchGroup,
} from './academic-structure';
import { ResearchGroupEntity } from '../../domain/entities/research-group.entity';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import { createMock } from '../../testing/test-doubles.testing';

describe('research group of a person (v2.3 F1)', () => {
  const repository = createMock<AcademicStructureRepository>();
  const group = new ResearchGroupEntity(
    'group-1',
    'Semillero de Datos',
    'SEMILLERO',
    'program-1',
  );

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findResearchGroupById.mockResolvedValue(group);
  });

  it('keeps the id and the name of a group of the person program', async () => {
    await expect(
      resolveResearchGroup(repository, 'program-1', 'group-1'),
    ).resolves.toEqual({
      researchGroupId: 'group-1',
      researchGroup: 'Semillero de Datos',
    });
  });

  it('rejects a group of another program', async () => {
    await expect(
      resolveResearchGroup(repository, 'program-2', 'group-1'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('rejects an inactive or missing group', async () => {
    repository.findResearchGroupById.mockResolvedValue(
      new ResearchGroupEntity('group-1', 'X', 'SEMILLERO', 'program-1', false),
    );
    await expect(
      resolveResearchGroup(repository, 'program-1', 'group-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('removes it with null and leaves it alone when not sent', async () => {
    await expect(
      resolveResearchGroup(repository, 'program-1', null),
    ).resolves.toEqual({ researchGroupId: null, researchGroup: null });
    await expect(
      resolveResearchGroup(repository, 'program-1', undefined),
    ).resolves.toBeUndefined();
  });

  it('drops the old group when the person changes program without choosing one', async () => {
    await expect(
      researchGroupChange(
        repository,
        { programId: 'program-1', researchGroupId: 'group-1' },
        { programId: 'program-2' },
      ),
    ).resolves.toEqual({ researchGroupId: null, researchGroup: null });

    await expect(
      researchGroupChange(
        repository,
        { programId: 'program-1', researchGroupId: 'group-1' },
        { programId: 'program-1' },
      ),
    ).resolves.toBeUndefined();
  });

  it('validates a new group against the new program', async () => {
    await expect(
      researchGroupChange(
        repository,
        { programId: 'program-2', researchGroupId: null },
        { programId: 'program-1', researchGroupId: 'group-1' },
      ),
    ).resolves.toEqual({
      researchGroupId: 'group-1',
      researchGroup: 'Semillero de Datos',
    });
  });
});
