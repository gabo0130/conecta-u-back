import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'knowledge_areas' })
export class KnowledgeAreaOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  name: string;

  @ManyToOne(() => KnowledgeAreaOrmEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'parentId' })
  parent: KnowledgeAreaOrmEntity | null;

  @Column('uuid', { nullable: true })
  parentId: string | null;

  @Column({ default: true })
  active: boolean;
}
