import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { KnowledgeAreaEntity } from '../../../domain/entities/knowledge-area.entity';
import type {
  CreateKnowledgeAreaRepositoryDto,
  KnowledgeAreaRepository,
  UpdateKnowledgeAreaRepositoryDto,
} from '../../../domain/repositories/knowledge-area.repository.interface';
import { pickDefined } from '../../../shared/utils/pick-defined';
import { KnowledgeAreaOrmEntity } from './knowledge-area.orm-entity';

@Injectable()
export class TypeOrmKnowledgeAreaRepository implements KnowledgeAreaRepository {
  constructor(
    @InjectRepository(KnowledgeAreaOrmEntity)
    private readonly repository: Repository<KnowledgeAreaOrmEntity>,
  ) {}

  async findAll(onlyActive = true): Promise<KnowledgeAreaEntity[]> {
    const rows = await this.repository.find({
      where: onlyActive ? { active: true } : {},
      order: { name: 'ASC' },
    });
    return rows.map(toKnowledgeArea);
  }

  async findById(id: string): Promise<KnowledgeAreaEntity | null> {
    const row = await this.repository.findOne({ where: { id } });
    return row ? toKnowledgeArea(row) : null;
  }

  async findByIds(ids: string[]): Promise<KnowledgeAreaEntity[]> {
    if (ids.length === 0) return [];
    const rows = await this.repository.find({ where: { id: In(ids) } });
    return rows.map(toKnowledgeArea);
  }

  async create(
    data: CreateKnowledgeAreaRepositoryDto,
  ): Promise<KnowledgeAreaEntity> {
    return toKnowledgeArea(
      await this.repository.save(this.repository.create(data)),
    );
  }

  async update(
    id: string,
    data: UpdateKnowledgeAreaRepositoryDto,
  ): Promise<KnowledgeAreaEntity | null> {
    const row = await this.repository.findOne({ where: { id } });
    if (!row) return null;
    const saved = await this.repository.save(
      this.repository.merge(row, pickDefined(data)),
    );
    return toKnowledgeArea(saved);
  }

  hasActiveChildren(id: string): Promise<boolean> {
    return this.repository.exists({ where: { parentId: id, active: true } });
  }
}

const toKnowledgeArea = (row: KnowledgeAreaOrmEntity) =>
  new KnowledgeAreaEntity(row.id, row.name, row.parentId, row.active);
