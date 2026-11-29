import { CatalogsController } from './catalogs.controller';

function mockUseCase() {
  return { execute: jest.fn() };
}

describe('CatalogsController', () => {
  const listProgramsUseCase = mockUseCase();
  const searchSkillsUseCase = mockUseCase();
  const proposeSkillUseCase = mockUseCase();
  const listProjectTypesUseCase = mockUseCase();
  const listProjectCategoriesUseCase = mockUseCase();
  const academicStructure = mockUseCase();
  const researchGroups = { list: jest.fn() };
  const knowledgeAreas = { list: jest.fn() };

  const controller = new CatalogsController(
    listProgramsUseCase as never,
    searchSkillsUseCase as never,
    proposeSkillUseCase as never,
    listProjectTypesUseCase as never,
    listProjectCategoriesUseCase as never,
    academicStructure as never,
    researchGroups as never,
    knowledgeAreas as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('exposes only the active academic structure and knowledge areas (v2.3)', () => {
    void controller.getAcademicStructure();
    expect(academicStructure.execute).toHaveBeenCalledWith();
    void controller.listResearchGroups({ programId: 'program-1' });
    expect(researchGroups.list).toHaveBeenCalledWith({
      programId: 'program-1',
      onlyActive: true,
    });
    void controller.listKnowledgeAreas();
    expect(knowledgeAreas.list).toHaveBeenCalledWith(true);
  });

  it('delegates listPrograms to use case', () => {
    void controller.listPrograms();
    expect(listProgramsUseCase.execute).toHaveBeenCalledWith();
  });

  it('delegates searchSkills to use case with query and type', () => {
    const query = { q: 'rea', type: 'CONOCIMIENTO' as const };
    void controller.searchSkills(query);
    expect(searchSkillsUseCase.execute).toHaveBeenCalledWith(query);
  });

  it('delegates proposeSkill to use case', () => {
    const dto = { name: 'Rust', type: 'CONOCIMIENTO' };
    void controller.proposeSkill(dto as never);
    expect(proposeSkillUseCase.execute).toHaveBeenCalledWith(dto);
  });

  it('delegates listProjectTypes to use case', () => {
    void controller.listProjectTypes();
    expect(listProjectTypesUseCase.execute).toHaveBeenCalledWith();
  });

  it('delegates listProjectCategories to use case', () => {
    void controller.listProjectCategories();
    expect(listProjectCategoriesUseCase.execute).toHaveBeenCalledWith();
  });
});
