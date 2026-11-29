import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  RESEARCH_GROUP_TYPES,
  type ResearchGroupType,
} from '../../../domain/entities/research-group.entity';
import { ProgramOrmEntity } from './program.orm-entity';

@Entity({ name: 'research_groups' })
export class ResearchGroupOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({
    type: 'enum',
    enum: [...RESEARCH_GROUP_TYPES],
    enumName: 'research_group_type',
  })
  type: ResearchGroupType;

  @ManyToOne(() => ProgramOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'programId' })
  program: ProgramOrmEntity;

  @Column('uuid')
  programId: string;

  @Column({ default: true })
  active: boolean;
}
