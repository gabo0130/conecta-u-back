import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ResearchGroupsQueryDto } from '../../application/dto/academic-structure.dto';
import {
  GetAcademicStructureUseCase,
  ManageResearchGroupsUseCase,
} from '../../application/use-cases/academic-structure.use-cases';
import { ManageKnowledgeAreasUseCase } from '../../application/use-cases/knowledge-areas.use-case';
import { ProposeSkillDto } from '../../application/dto/propose-skill.dto';
import { SearchSkillsQueryDto } from '../../application/dto/search-skills-query.dto';
import { ListProgramsUseCase } from '../../application/use-cases/list-programs.use-case';
import { ListProjectCategoriesUseCase } from '../../application/use-cases/list-project-categories.use-case';
import { ListProjectTypesUseCase } from '../../application/use-cases/list-project-types.use-case';
import { ProposeSkillUseCase } from '../../application/use-cases/propose-skill.use-case';
import { SearchSkillsUseCase } from '../../application/use-cases/search-skills.use-case';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

@Controller('catalogs')
export class CatalogsController {
  constructor(
    private readonly listProgramsUseCase: ListProgramsUseCase,
    private readonly searchSkillsUseCase: SearchSkillsUseCase,
    private readonly proposeSkillUseCase: ProposeSkillUseCase,
    private readonly listProjectTypesUseCase: ListProjectTypesUseCase,
    private readonly listProjectCategoriesUseCase: ListProjectCategoriesUseCase,
    private readonly academicStructure: GetAcademicStructureUseCase,
    private readonly researchGroups: ManageResearchGroupsUseCase,
    private readonly knowledgeAreas: ManageKnowledgeAreasUseCase,
  ) {}

  /** v2.3 (F1): Facultad → Departamento → Programa → Grupo o Semillero, solo lo activo. Público (registro). */
  @Get('academic-structure')
  getAcademicStructure() {
    return this.academicStructure.execute();
  }

  /** v2.3 (F1): semilleros y grupos activos, filtrables por programa. Público (registro). */
  @Get('research-groups')
  listResearchGroups(@Query() query: ResearchGroupsQueryDto) {
    return this.researchGroups.list({ ...query, onlyActive: true });
  }

  /** v2.3 (F2): áreas de conocimiento activas para registrar un proyecto. */
  @UseGuards(JwtAuthGuard)
  @Get('knowledge-areas')
  listKnowledgeAreas() {
    return this.knowledgeAreas.list(true);
  }

  @Get('programs')
  listPrograms() {
    return this.listProgramsUseCase.execute();
  }

  @UseGuards(JwtAuthGuard)
  @Get('skills')
  searchSkills(@Query() query: SearchSkillsQueryDto) {
    return this.searchSkillsUseCase.execute(query);
  }

  @UseGuards(JwtAuthGuard)
  @Post('skills')
  proposeSkill(@Body() dto: ProposeSkillDto) {
    return this.proposeSkillUseCase.execute(dto);
  }

  @UseGuards(JwtAuthGuard, AuthorizationGuard)
  // El ADMIN también los necesita para mostrar el tipo y la categoría de cualquier proyecto.
  @Authorize({ anyOfRoles: ['LIDER', 'ADMIN'] })
  @Get('project-types')
  listProjectTypes() {
    return this.listProjectTypesUseCase.execute();
  }

  @UseGuards(JwtAuthGuard, AuthorizationGuard)
  @Authorize({ anyOfRoles: ['LIDER', 'ADMIN'] })
  @Get('project-categories')
  listProjectCategories() {
    return this.listProjectCategoriesUseCase.execute();
  }
}
