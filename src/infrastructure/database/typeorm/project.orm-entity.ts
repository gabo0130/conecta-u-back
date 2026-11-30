import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PROJECT_STATUSES } from '../../../domain/entities/project-status.type';
import { DeliverableOrmEntity } from './deliverable.orm-entity';
import { KnowledgeAreaOrmEntity } from './knowledge-area.orm-entity';
import { ProgramOrmEntity } from './program.orm-entity';
import { ProjectCategoryOrmEntity } from './project-category.orm-entity';
import { ProjectTypeOrmEntity } from './project-type.orm-entity';
import { SkillOrmEntity } from './skill.orm-entity';
import { UserOrmEntity } from './user.orm-entity';

@Entity({ name: 'projects' })
export class ProjectOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 160, nullable: false })
  title: string;

  @Column({ type: 'text', nullable: false })
  summary: string;

  @Column({ type: 'text', nullable: false })
  objectives: string;

  // v2.2, E5: NULL en los proyectos anteriores; el DTO exige ejecutora y duración al crear.
  @Column({ type: 'varchar', length: 150, nullable: true })
  executingEntity: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  sponsorEntity: string | null;

  @Column({ type: 'smallint', nullable: true })
  durationMonths: number | null;

  @ManyToOne(() => ProjectTypeOrmEntity, { eager: true })
  @JoinColumn({ name: 'typeId' })
  type: ProjectTypeOrmEntity;

  @Column('uuid')
  typeId: string;

  @ManyToOne(() => ProjectCategoryOrmEntity, { eager: true })
  @JoinColumn({ name: 'categoryId' })
  category: ProjectCategoryOrmEntity;

  @Column('uuid')
  categoryId: string;

  @ManyToOne(() => ProgramOrmEntity, { nullable: true })
  @JoinColumn({ name: 'programId' })
  program: ProgramOrmEntity | null;

  @Column('uuid', { nullable: true })
  programId: string | null;

  @Column({ type: 'jsonb', default: () => "'{}'" })
  typeData: Record<string, unknown>;

  // v2.3 (F2): áreas de conocimiento asociadas; `programId` queda en desuso.
  @ManyToMany(() => KnowledgeAreaOrmEntity)
  @JoinTable({
    name: 'project_knowledge_areas',
    joinColumn: { name: 'projectId' },
    inverseJoinColumn: { name: 'knowledgeAreaId' },
  })
  knowledgeAreas: KnowledgeAreaOrmEntity[];

  @ManyToMany(() => SkillOrmEntity)
  @JoinTable({
    name: 'project_skills',
    joinColumn: { name: 'projectId' },
    inverseJoinColumn: { name: 'skillId' },
  })
  knownSkills: SkillOrmEntity[];

  @OneToMany(() => DeliverableOrmEntity, (deliverable) => deliverable.project, {
    cascade: true,
  })
  deliverables: DeliverableOrmEntity[];

  // RESTRICT: borrar a un líder no puede arrastrar sus proyectos (se bloquea en DeleteUserUseCase).
  @ManyToOne(() => UserOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'leaderId' })
  leader: UserOrmEntity;

  @Column('uuid')
  leaderId: string;

  // Quién registró el proyecto (v2.1, A5): el líder o el ADMIN a su nombre.
  @ManyToOne(() => UserOrmEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdById' })
  createdBy: UserOrmEntity | null;

  @Column('uuid', { nullable: true })
  createdById: string | null;

  @Column({ type: 'enum', enum: [...PROJECT_STATUSES], default: 'BORRADOR' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
