import { DeliverableEntity } from './deliverable.entity';
import type { KnowledgeAreaEntity } from './knowledge-area.entity';
import type { ProjectStatus } from './project-status.type';
import { SkillEntity } from './skill.entity';

export interface ProjectProps {
  id: string;
  title: string;
  summary: string;
  objectives: string;
  typeId: string;
  categoryId: string;
  /** En desuso desde v2.3 (F2): se conserva el dato; los proyectos usan áreas de conocimiento. */
  programId: string | null;
  /** v2.3 (F2): áreas de conocimiento asociadas (al menos una al crear). */
  knowledgeAreas?: KnowledgeAreaEntity[];
  typeData: Record<string, unknown>;
  knownSkills: SkillEntity[];
  deliverables: DeliverableEntity[];
  leaderId: string;
  /** Quién lo registró: el líder o el ADMIN a su nombre (null en proyectos anteriores a v2.1). */
  createdById?: string | null;
  /** v2.2, E5: null en proyectos anteriores a v2.2. */
  executingEntity?: string | null;
  sponsorEntity?: string | null;
  durationMonths?: number | null;
  status: ProjectStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export class ProjectEntity {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly objectives: string;
  readonly typeId: string;
  readonly categoryId: string;
  readonly programId: string | null;
  readonly knowledgeAreas: KnowledgeAreaEntity[];
  readonly typeData: Record<string, unknown>;
  readonly knownSkills: SkillEntity[];
  readonly deliverables: DeliverableEntity[];
  readonly leaderId: string;
  readonly createdById: string | null;
  readonly executingEntity: string | null;
  readonly sponsorEntity: string | null;
  readonly durationMonths: number | null;
  readonly status: ProjectStatus;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;

  constructor(props: ProjectProps) {
    this.id = props.id;
    this.title = props.title;
    this.summary = props.summary;
    this.objectives = props.objectives;
    this.typeId = props.typeId;
    this.categoryId = props.categoryId;
    this.programId = props.programId;
    this.knowledgeAreas = props.knowledgeAreas ?? [];
    this.typeData = props.typeData;
    this.knownSkills = props.knownSkills;
    this.deliverables = props.deliverables;
    this.leaderId = props.leaderId;
    this.createdById = props.createdById ?? null;
    this.executingEntity = props.executingEntity ?? null;
    this.sponsorEntity = props.sponsorEntity ?? null;
    this.durationMonths = props.durationMonths ?? null;
    this.status = props.status;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
