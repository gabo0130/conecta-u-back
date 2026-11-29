import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CollaboratorEntity } from '../../domain/entities/collaborator.entity';
import {
  PHOTO_MAX_SIZE_BYTES,
  PHOTO_MAX_SIZE_MB,
  type PhotoMimeType,
  detectPhotoMimeType,
  photoStorageKey,
} from '../../domain/entities/profile-photo';
import type { CollaboratorRepository } from '../../domain/repositories/collaborator.repository.interface';
import type { FileStorage } from '../../domain/repositories/file-storage.interface';
import type { RecommendationRepository } from '../../domain/repositories/recommendation.repository.interface';
import {
  COLLABORATOR_REPOSITORY,
  FILE_STORAGE,
  RECOMMENDATION_REPOSITORY,
} from '../../shared/interfaces/tokens';
import { AppLoggerService } from '../../shared/logging/logger.service';
import type { Actor } from '../support/project-access';
import { findMyCollaboratorOrFail } from '../support/my-collaborator';

export const PHOTO_REQUIRED = 'Adjunta la foto (JPG o PNG)';
export const PHOTO_INVALID = 'La foto debe ser una imagen JPG o PNG';
export const PHOTO_TOO_LARGE = `La foto supera el tamaño máximo permitido (${PHOTO_MAX_SIZE_MB} MB)`;
export const PHOTO_NOT_FOUND = 'Esta persona no tiene foto de perfil';

export interface PhotoFile {
  content: Buffer;
  mimeType: string;
}

/**
 * v2.3 (F3, RF3 y RF11): la persona sube, cambia y quita su foto; el ADMIN la ve y la quita
 * desde la gestión de personas; el líder la ve solo de quien le fue recomendado. Se sirve por
 * el backend con autorización (no hay URL pública).
 */
@Injectable()
export class ProfilePhotoUseCase {
  private readonly logger: ReturnType<AppLoggerService['forContext']>;

  constructor(
    @Inject(COLLABORATOR_REPOSITORY)
    private readonly collaborators: CollaboratorRepository,
    @Inject(RECOMMENDATION_REPOSITORY)
    private readonly recommendations: RecommendationRepository,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
    appLogger: AppLoggerService,
  ) {
    this.logger = appLogger.forContext(ProfilePhotoUseCase.name);
  }

  async uploadMine(userId: string, file: { buffer: Buffer } | undefined) {
    const mimeType = validatePhoto(file);
    const person = await findMyCollaboratorOrFail(this.collaborators, userId);
    const key = photoStorageKey(person.id, randomUUID(), mimeType);
    await this.storage.put(key, file!.buffer, mimeType);
    const photoUpdatedAt = new Date();
    try {
      await this.collaborators.update(person.id, {
        photoKey: key,
        photoMimeType: mimeType,
        photoUpdatedAt,
      });
    } catch (error) {
      await this.discard(key);
      throw error;
    }
    if (person.photoKey) await this.discard(person.photoKey);
    return { photoUpdatedAt };
  }

  async getMine(userId: string): Promise<PhotoFile> {
    return this.read(
      await findMyCollaboratorOrFail(this.collaborators, userId),
    );
  }

  async deleteMine(userId: string): Promise<void> {
    await this.remove(
      await findMyCollaboratorOrFail(this.collaborators, userId),
    );
  }

  /** ADMIN: cualquiera; LIDER: solo quien le fue recomendado; la persona: la suya. */
  async getFor(actor: Actor, collaboratorId: string): Promise<PhotoFile> {
    const person = await this.findOrFail(collaboratorId);
    if (!(await this.canSee(actor, person))) {
      throw new ForbiddenException({
        message: 'No tienes acceso a la foto de esta persona',
      });
    }
    return this.read(person);
  }

  /** ADMIN, desde la gestión de personas. */
  async deleteByAdmin(collaboratorId: string): Promise<void> {
    await this.remove(await this.findOrFail(collaboratorId));
  }

  private async canSee(actor: Actor, person: CollaboratorEntity) {
    if (actor.role === 'ADMIN' || person.userId === actor.userId) return true;
    return (
      actor.role === 'LIDER' &&
      this.recommendations.isRecommendedToLeader(person.id, actor.userId)
    );
  }

  private async read(person: CollaboratorEntity): Promise<PhotoFile> {
    if (!person.photoKey || !person.photoMimeType) {
      throw new NotFoundException({ message: PHOTO_NOT_FOUND });
    }
    const content = await this.storage.get(person.photoKey);
    if (!content) throw new NotFoundException({ message: PHOTO_NOT_FOUND });
    return { content, mimeType: person.photoMimeType };
  }

  private async remove(person: CollaboratorEntity): Promise<void> {
    if (!person.photoKey) {
      throw new NotFoundException({ message: PHOTO_NOT_FOUND });
    }
    await this.collaborators.update(person.id, {
      photoKey: null,
      photoMimeType: null,
      photoUpdatedAt: null,
    });
    await this.discard(person.photoKey);
  }

  private async findOrFail(id: string): Promise<CollaboratorEntity> {
    const person = await this.collaborators.findById(id);
    if (!person)
      throw new NotFoundException({ message: 'Recurso no encontrado' });
    return person;
  }

  /** Borrar el archivo viejo no debe tumbar la operación: queda en el registro. */
  private async discard(key: string): Promise<void> {
    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.error(
        'No se pudo borrar una foto del almacenamiento',
        error,
        {
          method: 'discard',
        },
      );
    }
  }
}

/** Tamaño y tipo real (firma del archivo) antes de escribir nada. */
export function validatePhoto(
  file: { buffer: Buffer } | undefined,
): PhotoMimeType {
  if (!file || file.buffer.length === 0) {
    throw new BadRequestException({ message: PHOTO_REQUIRED });
  }
  if (file.buffer.length > PHOTO_MAX_SIZE_BYTES) {
    throw new PayloadTooLargeException({ message: PHOTO_TOO_LARGE });
  }
  const mimeType = detectPhotoMimeType(file.buffer);
  if (!mimeType) {
    throw new UnprocessableEntityException({ message: PHOTO_INVALID });
  }
  return mimeType;
}
