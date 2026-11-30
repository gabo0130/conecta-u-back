import type { AvailabilityStatus } from './availability-status.type';
import { CollaboratorSkillEntity } from './collaborator-skill.entity';
import type { CollaboratorSource } from './collaborator-source.type';
import { ExperienceEntity } from './experience.entity';
import type { DocumentType } from './person-identification';
import type { PersonType } from './person-type.type';

export interface CollaboratorProps {
  id: string;
  email: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  personType: PersonType;
  programId: string;
  semester?: number | null;
  /** Nombre del semillero o grupo (texto): el del catálogo o uno anterior a v2.3. */
  researchGroup?: string | null;
  /** v2.3 (F1): semillero o grupo del catálogo del programa de la persona. */
  researchGroupId?: string | null;
  /** v2.3 (F3): foto de perfil en el almacenamiento privado (RT16). */
  photoKey?: string | null;
  photoMimeType?: string | null;
  photoUpdatedAt?: Date | null;
  summary?: string | null;
  profileUrl?: string | null;
  availabilityStatus?: AvailabilityStatus;
  weeklyHours?: number;
  dataConsent?: boolean;
  dataConsentAt?: Date | null;
  truthfulnessDeclared?: boolean;
  truthfulnessDeclaredAt?: Date | null;
  source?: CollaboratorSource;
  active?: boolean;
  documentType?: DocumentType | null;
  documentNumber?: string | null;
  phone?: string | null;
  nationality?: string | null;
  alternateEmail?: string | null;
  institutionalCode?: string | null;
  skills?: CollaboratorSkillEntity[];
  experiences?: ExperienceEntity[];
}

export class CollaboratorEntity {
  readonly id: string;
  readonly email: string;
  readonly userId: string | null;
  readonly firstName: string;
  readonly lastName: string;
  readonly personType: PersonType;
  readonly programId: string;
  readonly semester: number | null;
  readonly researchGroup: string | null;
  readonly researchGroupId: string | null;
  readonly photoKey: string | null;
  readonly photoMimeType: string | null;
  readonly photoUpdatedAt: Date | null;
  readonly summary: string | null;
  readonly profileUrl: string | null;
  readonly availabilityStatus: AvailabilityStatus;
  readonly weeklyHours: number;
  readonly dataConsent: boolean;
  readonly dataConsentAt: Date | null;
  // Declaración de veracidad (v2.2, E2; buena fe, art. 83 de la Constitución).
  readonly truthfulnessDeclared: boolean;
  readonly truthfulnessDeclaredAt: Date | null;
  readonly source: CollaboratorSource;
  readonly active: boolean;
  // Identificación y contacto (v2.1). Pueden faltar en personas anteriores a v2.1.
  readonly documentType: DocumentType | null;
  readonly documentNumber: string | null;
  readonly phone: string | null;
  readonly nationality: string | null;
  readonly alternateEmail: string | null;
  readonly institutionalCode: string | null;
  readonly skills: CollaboratorSkillEntity[];
  readonly experiences: ExperienceEntity[];

  constructor(props: CollaboratorProps) {
    this.id = props.id;
    this.email = props.email;
    this.userId = props.userId;
    this.firstName = props.firstName;
    this.lastName = props.lastName;
    this.personType = props.personType;
    this.programId = props.programId;
    this.semester = props.semester ?? null;
    this.researchGroup = props.researchGroup ?? null;
    this.researchGroupId = props.researchGroupId ?? null;
    this.photoKey = props.photoKey ?? null;
    this.photoMimeType = props.photoMimeType ?? null;
    this.photoUpdatedAt = props.photoUpdatedAt ?? null;
    this.summary = props.summary ?? null;
    this.profileUrl = props.profileUrl ?? null;
    this.availabilityStatus = props.availabilityStatus ?? 'DISPONIBLE';
    this.weeklyHours = props.weeklyHours ?? 0;
    this.dataConsent = props.dataConsent ?? false;
    this.dataConsentAt = props.dataConsentAt ?? null;
    this.truthfulnessDeclared = props.truthfulnessDeclared ?? false;
    this.truthfulnessDeclaredAt = props.truthfulnessDeclaredAt ?? null;
    this.source = props.source ?? 'REGISTRO';
    this.active = props.active ?? true;
    this.documentType = props.documentType ?? null;
    this.documentNumber = props.documentNumber ?? null;
    this.phone = props.phone ?? null;
    this.nationality = props.nationality ?? null;
    this.alternateEmail = props.alternateEmail ?? null;
    this.institutionalCode = props.institutionalCode ?? null;
    this.skills = props.skills ?? [];
    this.experiences = props.experiences ?? [];
  }
}
