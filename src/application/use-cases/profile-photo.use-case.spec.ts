import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ProfilePhotoUseCase, validatePhoto } from './profile-photo.use-case';
import type { CollaboratorRepository } from '../../domain/repositories/collaborator.repository.interface';
import type { FileStorage } from '../../domain/repositories/file-storage.interface';
import type { RecommendationRepository } from '../../domain/repositories/recommendation.repository.interface';
import type { AppLoggerService } from '../../shared/logging/logger.service';
import {
  buildCollaborator,
  createMock,
} from '../../testing/test-doubles.testing';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]);
const PDF = Buffer.from('%PDF-1.7');

describe('ProfilePhotoUseCase (v2.3 F3)', () => {
  const collaborators = createMock<CollaboratorRepository>();
  const recommendations = createMock<RecommendationRepository>();
  const storage = createMock<FileStorage>();
  const logger = { error: jest.fn() };
  const appLogger = {
    forContext: () => logger,
  } as unknown as AppLoggerService;
  const useCase = new ProfilePhotoUseCase(
    collaborators,
    recommendations,
    storage,
    appLogger,
  );
  const person = buildCollaborator({ id: 'person-1', userId: 'user-1' });
  const withPhoto = buildCollaborator({
    id: 'person-1',
    userId: 'user-1',
    photoKey: 'profile-photos/person-1/old.png',
    photoMimeType: 'image/png',
    photoUpdatedAt: new Date('2026-11-01'),
  });

  beforeEach(() => {
    jest.clearAllMocks();
    collaborators.findByUserId.mockResolvedValue(person);
    collaborators.findById.mockResolvedValue(withPhoto);
    collaborators.update.mockResolvedValue(withPhoto);
    storage.get.mockResolvedValue(PNG);
  });

  describe('validatePhoto', () => {
    it('accepts JPG and PNG by their content', () => {
      expect(validatePhoto({ buffer: PNG })).toBe('image/png');
      expect(validatePhoto({ buffer: JPG })).toBe('image/jpeg');
    });

    it('rejects a PDF, an empty file and one over 2 MB', () => {
      expect(() => validatePhoto({ buffer: PDF })).toThrow(
        UnprocessableEntityException,
      );
      expect(() => validatePhoto(undefined)).toThrow(BadRequestException);
      expect(() =>
        validatePhoto({ buffer: Buffer.alloc(2 * 1024 * 1024 + 1, 0xff) }),
      ).toThrow(PayloadTooLargeException);
    });
  });

  it('stores a new photo under a system key and replaces the old one', async () => {
    collaborators.findByUserId.mockResolvedValue(withPhoto);

    const result = await useCase.uploadMine('user-1', { buffer: JPG });

    const [key, content, mimeType] = storage.put.mock.calls[0];
    expect(key).toMatch(/^profile-photos\/person-1\/[0-9a-f-]+\.jpg$/);
    expect(content).toBe(JPG);
    expect(mimeType).toBe('image/jpeg');
    expect(collaborators.update).toHaveBeenCalledWith('person-1', {
      photoKey: key,
      photoMimeType: 'image/jpeg',
      photoUpdatedAt: result.photoUpdatedAt,
    });
    expect(storage.delete).toHaveBeenCalledWith(
      'profile-photos/person-1/old.png',
    );
  });

  it('removes the uploaded file when the database write fails', async () => {
    collaborators.update.mockRejectedValue(new Error('db'));

    await expect(useCase.uploadMine('user-1', { buffer: PNG })).rejects.toThrow(
      'db',
    );
    expect(storage.delete).toHaveBeenCalledWith(storage.put.mock.calls[0][0]);
  });

  it('lets the leader see only people recommended to them', async () => {
    recommendations.isRecommendedToLeader.mockResolvedValue(false);
    await expect(
      useCase.getFor({ userId: 'leader-1', role: 'LIDER' }, 'person-1'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    recommendations.isRecommendedToLeader.mockResolvedValue(true);
    await expect(
      useCase.getFor({ userId: 'leader-1', role: 'LIDER' }, 'person-1'),
    ).resolves.toEqual({ content: PNG, mimeType: 'image/png' });
    expect(recommendations.isRecommendedToLeader).toHaveBeenCalledWith(
      'person-1',
      'leader-1',
    );
  });

  it('lets the admin and the person themselves see it', async () => {
    await expect(
      useCase.getFor({ userId: 'admin-1', role: 'ADMIN' }, 'person-1'),
    ).resolves.toEqual({ content: PNG, mimeType: 'image/png' });
    await expect(
      useCase.getFor({ userId: 'user-1', role: 'COLABORADOR' }, 'person-1'),
    ).resolves.toEqual({ content: PNG, mimeType: 'image/png' });
    expect(recommendations.isRecommendedToLeader).not.toHaveBeenCalled();
  });

  it('answers 404 when there is no photo', async () => {
    await expect(useCase.getMine('user-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(useCase.deleteMine('user-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('the admin removes it from the record and the storage', async () => {
    await useCase.deleteByAdmin('person-1');

    expect(collaborators.update).toHaveBeenCalledWith('person-1', {
      photoKey: null,
      photoMimeType: null,
      photoUpdatedAt: null,
    });
    expect(storage.delete).toHaveBeenCalledWith(
      'profile-photos/person-1/old.png',
    );
  });

  it('does not fail when the old file cannot be deleted', async () => {
    storage.delete.mockRejectedValue(new Error('s3'));

    await expect(useCase.deleteByAdmin('person-1')).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalled();
  });
});
