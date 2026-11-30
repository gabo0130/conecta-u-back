import type { KnowledgeAreaEntity } from '../entities/knowledge-area.entity';

export interface CreateKnowledgeAreaRepositoryDto {
  name: string;
  parentId: string | null;
}

export interface UpdateKnowledgeAreaRepositoryDto {
  name?: string;
  parentId?: string | null;
  active?: boolean;
}

/** Catálogo de áreas de conocimiento (v2.3, F2). */
export interface KnowledgeAreaRepository {
  findAll(onlyActive?: boolean): Promise<KnowledgeAreaEntity[]>;
  findById(id: string): Promise<KnowledgeAreaEntity | null>;
  findByIds(ids: string[]): Promise<KnowledgeAreaEntity[]>;
  create(data: CreateKnowledgeAreaRepositoryDto): Promise<KnowledgeAreaEntity>;
  update(
    id: string,
    data: UpdateKnowledgeAreaRepositoryDto,
  ): Promise<KnowledgeAreaEntity | null>;
  hasActiveChildren(id: string): Promise<boolean>;
}
