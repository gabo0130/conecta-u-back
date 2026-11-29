import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'faculties' })
export class FacultyOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  name: string;

  @Column({ default: true })
  active: boolean;
}
