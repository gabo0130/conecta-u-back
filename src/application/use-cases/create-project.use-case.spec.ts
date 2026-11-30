import {
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { CreateProjectUseCase } from './create-project.use-case';
import type { KnowledgeAreaRepository } from '../../domain/repositories/knowledge-area.repository.interface';
import { KnowledgeAreaEntity } from '../../domain/entities/knowledge-area.entity';
import type { ProjectCategoryRepository } from '../../domain/repositories/project-category.repository.interface';
import type { ProjectTypeRepository } from '../../domain/repositories/project-type.repository.interface';
import type { ProjectRepository } from '../../domain/repositories/project.repository.interface';
import type { SkillRepository } from '../../domain/repositories/skill.repository.interface';
import type { UserRepository } from '../../domain/repositories/user.repository.interface';
import type { CreateProjectDto } from '../dto/create-project.dto';
import {
  buildProject,
  buildProjectCategory,
  buildProjectType,
  buildSkill,
  buildUser,
  createMock,
} from '../../testing/test-doubles.testing';

describe('CreateProjectUseCase', () => {
  const projectRepository = createMock<ProjectRepository>();
  const projectTypeRepository = createMock<ProjectTypeRepository>();
  const projectCategoryRepository = createMock<ProjectCategoryRepository>();
  const knowledgeAreaRepository = createMock<KnowledgeAreaRepository>();
  const skillRepository = createMock<SkillRepository>();
  const userRepository = createMock<UserRepository>();
  const useCase = new CreateProjectUseCase(
    projectRepository,
    projectTypeRepository,
    projectCategoryRepository,
    knowledgeAreaRepository,
    skillRepository,
    userRepository,
  );
  const leader = { userId: 'leader-1', role: 'LIDER' as const };
  const admin = { userId: 'admin-1', role: 'ADMIN' as const };

  const dto: CreateProjectDto = {
    title: 'Conecta U',
    summary: 'Resumen',
    objectives: 'Objetivos',
    executingEntity: 'Universidad Francisco de Paula Santander',
    sponsorEntity: 'Gobernación de Norte de Santander',
    durationMonths: 6,
    typeId: 'type-1',
    categoryId: 'category-1',
    knowledgeAreaIds: ['area-1'],
    typeData: { asignatura: 'Seminario III' },
    knownSkillIds: ['skill-1'],
    deliverables: [{ name: 'PMV', scope: 'Iteración 1' }],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    projectTypeRepository.findById.mockResolvedValue(buildProjectType());
    projectCategoryRepository.findById.mockResolvedValue(
      buildProjectCategory(),
    );
    knowledgeAreaRepository.findByIds.mockResolvedValue([
      new KnowledgeAreaEntity('area-1', 'Ingeniería y tecnología'),
    ]);
    skillRepository.findByIds.mockResolvedValue([buildSkill()]);
    projectRepository.create.mockResolvedValue(buildProject());
  });

  it('creates the project after validating every catalog reference', async () => {
    const result = await useCase.execute(leader, dto);

    expect(projectRepository.create).toHaveBeenCalledWith({
      ...dto,
      leaderId: 'leader-1',
      createdById: 'leader-1',
    });
    expect(result.status).toBe('BORRADOR');
  });

  it('stores no sponsor when it is not sent (v2.2, E5)', async () => {
    await useCase.execute(leader, { ...dto, sponsorEntity: undefined });

    expect(projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        executingEntity: 'Universidad Francisco de Paula Santander',
        sponsorEntity: null,
        durationMonths: 6,
      }),
    );
  });

  it('defaults typeData when it is omitted', async () => {
    projectTypeRepository.findById.mockResolvedValue(
      buildProjectType({ templateFields: [] }),
    );

    await useCase.execute(leader, { ...dto, typeData: undefined });

    expect(projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ typeData: {} }),
    );
  });

  it('associates the project with its knowledge areas (v2.3 F2)', async () => {
    await useCase.execute(leader, dto);

    expect(knowledgeAreaRepository.findByIds).toHaveBeenCalledWith(['area-1']);
    expect(projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ knowledgeAreaIds: ['area-1'] }),
    );
  });

  it('rejects a missing or inactive knowledge area', async () => {
    knowledgeAreaRepository.findByIds.mockResolvedValue([
      new KnowledgeAreaEntity('area-1', 'Arte', null, false),
    ]);

    await expect(useCase.execute(leader, dto)).rejects.toThrow(
      'Área de conocimiento no encontrada',
    );
    expect(projectRepository.create).not.toHaveBeenCalled();
  });

  it.each([
    ['type', () => projectTypeRepository.findById.mockResolvedValue(null)],
    [
      'inactive type',
      () =>
        projectTypeRepository.findById.mockResolvedValue(
          buildProjectType({ active: false }),
        ),
    ],
    [
      'category',
      () => projectCategoryRepository.findById.mockResolvedValue(null),
    ],
    [
      'knowledge area',
      () => knowledgeAreaRepository.findByIds.mockResolvedValue([]),
    ],
    ['known skill', () => skillRepository.findByIds.mockResolvedValue([])],
  ])('rejects a missing %s with 404', async (_label, arrange) => {
    arrange();

    await expect(useCase.execute(leader, dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(projectRepository.create).not.toHaveBeenCalled();
  });

  it('rejects typeData that does not match the type template', async () => {
    await expect(
      useCase.execute(leader, { ...dto, typeData: {} }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  describe('ADMIN registra a nombre de un líder (v2.1, A5)', () => {
    it('creates the project for the chosen active leader and records the admin as author', async () => {
      userRepository.findById.mockResolvedValue(
        buildUser({ id: 'leader-9', role: 'LIDER' }),
      );

      await useCase.execute(admin, { ...dto, leaderId: 'leader-9' });

      expect(projectRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          leaderId: 'leader-9',
          createdById: 'admin-1',
        }),
      );
    });

    it('ignores leaderId when a LIDER registers: the project is always theirs', async () => {
      await useCase.execute(leader, { ...dto, leaderId: 'someone-else' });

      expect(userRepository.findById).not.toHaveBeenCalled();
      expect(projectRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ leaderId: 'leader-1' }),
      );
    });

    it.each([
      ['no leader is chosen', undefined, null],
      ['the leader does not exist', 'ghost', null],
      [
        'the user is not a LIDER',
        'u-1',
        buildUser({ id: 'u-1', role: 'COLABORADOR' }),
      ],
      [
        'the leader is inactive',
        'u-2',
        buildUser({ id: 'u-2', role: 'LIDER', active: false }),
      ],
    ])('422 when %s', async (_case, leaderId, found) => {
      userRepository.findById.mockResolvedValue(found);

      await expect(
        useCase.execute(admin, { ...dto, leaderId }),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
      expect(projectRepository.create).not.toHaveBeenCalled();
    });
  });
});
