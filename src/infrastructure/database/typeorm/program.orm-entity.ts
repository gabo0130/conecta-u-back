import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DepartmentOrmEntity } from './department.orm-entity';

@Entity({ name: 'programs' })
export class ProgramOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  faculty: string | null;

  @ManyToOne(() => DepartmentOrmEntity, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'departmentId' })
  department: DepartmentOrmEntity | null;

  @Column('uuid', { nullable: true })
  departmentId: string | null;

  @Column({ default: true })
  active: boolean;
}
