import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ResearchGroupOrmEntity } from './research-group.orm-entity';
import { AVAILABILITY_STATUSES } from '../../../domain/entities/availability-status.type';
import { COLLABORATOR_SOURCES } from '../../../domain/entities/collaborator-source.type';
import { PERSON_TYPES } from '../../../domain/entities/person-type.type';
import { EMBEDDING_COLUMN_DIMENSIONS } from './required-profile.orm-entity';
import { CollaboratorSkillOrmEntity } from './collaborator-skill.orm-entity';
import { ExperienceOrmEntity } from './experience.orm-entity';
import { ProgramOrmEntity } from './program.orm-entity';
import { UserOrmEntity } from './user.orm-entity';

@Entity({ name: 'collaborators' })
// Documento de identidad = clave única de negocio (v2.1, A1); la PK técnica sigue siendo el uuid.
@Index('UQ_collaborators_document', ['documentType', 'documentNumber'], {
  unique: true,
  where: '"documentNumber" IS NOT NULL',
})
export class CollaboratorOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column('uuid', { nullable: true, unique: true })
  userId: string | null;

  @OneToOne(() => UserOrmEntity, (user) => user.collaborator, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'userId' })
  user: UserOrmEntity | null;

  @Column({ type: 'varchar', length: 80 })
  firstName: string;

  @Column({ type: 'varchar', length: 80 })
  lastName: string;

  @Column({ type: 'enum', enum: [...PERSON_TYPES] })
  personType: string;

  @ManyToOne(() => ProgramOrmEntity)
  @JoinColumn({ name: 'programId' })
  program: ProgramOrmEntity;

  @Column('uuid')
  programId: string;

  @Column({ type: 'smallint', nullable: true })
  semester: number | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  researchGroup: string | null;

  // v2.3 (F1): semillero o grupo del catálogo; `researchGroup` guarda su nombre.
  @ManyToOne(() => ResearchGroupOrmEntity, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'researchGroupId' })
  researchGroupRef: ResearchGroupOrmEntity | null;

  @Column('uuid', { nullable: true })
  researchGroupId: string | null;

  // v2.3 (F3): foto de perfil en el almacenamiento privado (RT16).
  @Column({ type: 'varchar', length: 300, nullable: true })
  photoKey: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  photoMimeType: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  photoUpdatedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  profileUrl: string | null;

  @Column({
    type: 'enum',
    enum: [...AVAILABILITY_STATUSES],
    default: 'DISPONIBLE',
  })
  availabilityStatus: string;

  @Column({ type: 'smallint', default: 0 })
  weeklyHours: number;

  @Column({ default: false })
  dataConsent: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  dataConsentAt: Date | null;

  @Column({ default: false })
  truthfulnessDeclared: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  truthfulnessDeclaredAt: Date | null;

  @Column({
    type: 'enum',
    enum: [...COLLABORATOR_SOURCES],
    default: 'REGISTRO',
  })
  source: string;

  @Column({ default: true })
  active: boolean;

  // Identificación y contacto (v2.1, A1–A4). NULL en personas anteriores; los DTO las exigen.
  @Column({ type: 'varchar', length: 4, nullable: true })
  documentType: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  documentNumber: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  nationality: string | null;

  @Column({ type: 'varchar', length: 254, nullable: true })
  alternateEmail: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  institutionalCode: string | null;

  // Embedding del perfil para el matchmaking semántico (RF11). `select: false`: solo lo lee el matchmaking.
  @Column({
    type: 'vector',
    length: EMBEDDING_COLUMN_DIMENSIONS,
    nullable: true,
    select: false,
  })
  profileEmbedding?: number[] | null;

  @Column({ type: 'timestamptz', nullable: true })
  embeddingUpdatedAt: Date | null;

  /** Modelo que generó `profileEmbedding`: si no es el actual, el embedding está desactualizado. */
  @Column({ type: 'varchar', length: 80, nullable: true })
  embeddingModel: string | null;

  /** sha256 del texto con que se calculó `profileEmbedding`: si no cambió, se reutiliza. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  embeddingTextHash: string | null;

  @OneToMany(() => CollaboratorSkillOrmEntity, (skill) => skill.collaborator, {
    cascade: true,
  })
  skills: CollaboratorSkillOrmEntity[];

  @OneToMany(
    () => ExperienceOrmEntity,
    (experience) => experience.collaborator,
    { cascade: true },
  )
  experiences: ExperienceOrmEntity[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
