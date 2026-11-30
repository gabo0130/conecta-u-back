import 'dotenv/config';
import { DataSource } from 'typeorm';
import { CollaboratorOrmEntity } from './typeorm/collaborator.orm-entity';
import { CollaboratorSkillOrmEntity } from './typeorm/collaborator-skill.orm-entity';
import { DeliverableOrmEntity } from './typeorm/deliverable.orm-entity';
import { ExperienceCertificateOrmEntity } from './typeorm/experience-certificate.orm-entity';
import { InvitationOrmEntity } from './typeorm/invitation.orm-entity';
import { PasswordResetTokenOrmEntity } from './typeorm/password-reset-token.orm-entity';
import { ExperienceOrmEntity } from './typeorm/experience.orm-entity';
import { ImportRunOrmEntity } from './typeorm/import-run.orm-entity';
import { ProgramOrmEntity } from './typeorm/program.orm-entity';
import { DepartmentOrmEntity } from './typeorm/department.orm-entity';
import { FacultyOrmEntity } from './typeorm/faculty.orm-entity';
import { KnowledgeAreaOrmEntity } from './typeorm/knowledge-area.orm-entity';
import { ResearchGroupOrmEntity } from './typeorm/research-group.orm-entity';
import { ProjectCategoryOrmEntity } from './typeorm/project-category.orm-entity';
import { ProjectTypeOrmEntity } from './typeorm/project-type.orm-entity';
import { ProjectOrmEntity } from './typeorm/project.orm-entity';
import { ProjectAnalysisOrmEntity } from './typeorm/project-analysis.orm-entity';
import { RecommendationOrmEntity } from './typeorm/recommendation.orm-entity';
import { RequiredProfileSkillOrmEntity } from './typeorm/required-profile-skill.orm-entity';
import { RequiredProfileOrmEntity } from './typeorm/required-profile.orm-entity';
import { SkillOrmEntity } from './typeorm/skill.orm-entity';
import { UserOrmEntity } from './typeorm/user.orm-entity';

const sslEnabled = process.env.DB_SSL === 'true';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [
    UserOrmEntity,
    FacultyOrmEntity,
    DepartmentOrmEntity,
    ProgramOrmEntity,
    ResearchGroupOrmEntity,
    KnowledgeAreaOrmEntity,
    CollaboratorOrmEntity,
    SkillOrmEntity,
    CollaboratorSkillOrmEntity,
    ExperienceOrmEntity,
    ExperienceCertificateOrmEntity,
    ProjectTypeOrmEntity,
    ProjectCategoryOrmEntity,
    ProjectOrmEntity,
    DeliverableOrmEntity,
    ImportRunOrmEntity,
    ProjectAnalysisOrmEntity,
    RequiredProfileOrmEntity,
    RequiredProfileSkillOrmEntity,
    RecommendationOrmEntity,
    InvitationOrmEntity,
    PasswordResetTokenOrmEntity,
  ],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
  ssl: sslEnabled ? { rejectUnauthorized: false } : false,
});
