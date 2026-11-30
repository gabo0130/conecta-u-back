import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  consentFields,
  truthfulnessFields,
} from '../../domain/entities/data-consent';
import {
  ALTERNATE_EMAIL_SAME_ERROR,
  isSameEmail,
} from '../../domain/entities/person-identification';
import type { CollaboratorRepository } from '../../domain/repositories/collaborator.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import {
  ACADEMIC_STRUCTURE_REPOSITORY,
  COLLABORATOR_REPOSITORY,
  PROGRAM_REPOSITORY,
} from '../../shared/interfaces/tokens';
import { researchGroupChange } from '../support/academic-structure';
import { pickDefined } from '../../shared/utils/pick-defined';
import { UpdateCollaboratorDto } from '../dto/update-collaborator.dto';
import { toCollaboratorProfileResponse } from '../mappers/collaborator-response.mapper';
import { findProgramOrFail } from '../support/catalog-references';
import { assertDocumentChange } from '../support/person-document';
import {
  COLLABORATOR_PROFILE_NOT_FOUND,
  findMyCollaboratorOrFail,
} from '../support/my-collaborator';

@Injectable()
export class UpdateMyCollaboratorProfileUseCase {
  constructor(
    @Inject(COLLABORATOR_REPOSITORY)
    private readonly collaboratorRepository: CollaboratorRepository,
    @Inject(PROGRAM_REPOSITORY)
    private readonly programRepository: ProgramRepository,
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly academicStructure: AcademicStructureRepository,
  ) {}

  async execute(userId: string, data: UpdateCollaboratorDto) {
    const collaborator = await findMyCollaboratorOrFail(
      this.collaboratorRepository,
      userId,
    );

    if (isSameEmail(data.alternateEmail, collaborator.email)) {
      throw new UnprocessableEntityException({
        message: ALTERNATE_EMAIL_SAME_ERROR,
      });
    }
    const changesDocument = await assertDocumentChange(
      this.collaboratorRepository,
      collaborator,
      data,
    );
    // Completar un documento que falta sí; cambiar uno guardado, solo el ADMIN (evita suplantación).
    if (changesDocument && collaborator.documentNumber) {
      throw new ForbiddenException({ message: DOCUMENT_CHANGE_FORBIDDEN });
    }
    if (data.programId !== undefined) {
      await findProgramOrFail(this.programRepository, data.programId);
    }

    const { dataConsent, truthfulnessDeclared, researchGroupId, ...fields } =
      data;
    const researchGroup = await researchGroupChange(
      this.academicStructure,
      collaborator,
      { programId: data.programId, researchGroupId },
    );
    const updated = await this.collaboratorRepository.update(collaborator.id, {
      ...pickDefined(fields),
      ...researchGroup,
      ...(dataConsent !== undefined ? consentFields(dataConsent) : {}),
      ...truthfulnessFields(truthfulnessDeclared),
    });

    if (!updated) {
      throw new NotFoundException({ message: COLLABORATOR_PROFILE_NOT_FOUND });
    }

    return toCollaboratorProfileResponse(updated);
  }
}

export const DOCUMENT_CHANGE_FORBIDDEN =
  'Solo el administrador puede cambiar tu documento. Escríbele si hay un error.';
