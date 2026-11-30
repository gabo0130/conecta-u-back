import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FacultyOrmEntity } from './faculty.orm-entity';

@Entity({ name: 'departments' })
export class DepartmentOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @ManyToOne(() => FacultyOrmEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'facultyId' })
  faculty: FacultyOrmEntity;

  @Column('uuid')
  facultyId: string;

  @Column({ default: true })
  active: boolean;
}
