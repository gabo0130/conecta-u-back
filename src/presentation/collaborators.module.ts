import { Module } from '@nestjs/common';
import { PersonAccountService } from '../application/support/person-account.service';
import { AddMyCollaboratorSkillUseCase } from '../application/use-cases/add-my-collaborator-skill.use-case';
import { CreateMyCollaboratorProfileUseCase } from '../application/use-cases/create-my-collaborator-profile.use-case';
import { DeleteMyExperienceCertificateUseCase } from '../application/use-cases/delete-my-experience-certificate.use-case';
import { GetExperienceCertificateUseCase } from '../application/use-cases/get-experience-certificate.use-case';
import { UploadMyExperienceCertificateUseCase } from '../application/use-cases/upload-my-experience-certificate.use-case';
import { CreateMyExperienceUseCase } from '../application/use-cases/create-my-experience.use-case';
import { DeleteMyCollaboratorSkillUseCase } from '../application/use-cases/delete-my-collaborator-skill.use-case';
import { DeleteMyExperienceUseCase } from '../application/use-cases/delete-my-experience.use-case';
import { GetMyCollaboratorProfileUseCase } from '../application/use-cases/get-my-collaborator-profile.use-case';
import { ListMyCollaboratorSkillsUseCase } from '../application/use-cases/list-my-collaborator-skills.use-case';
import { UpdateMyAvailabilityUseCase } from '../application/use-cases/update-my-availability.use-case';
import { UpdateMyCollaboratorProfileUseCase } from '../application/use-cases/update-my-collaborator-profile.use-case';
import { UpdateMyCollaboratorSkillUseCase } from '../application/use-cases/update-my-collaborator-skill.use-case';
import { UpdateMyExperienceUseCase } from '../application/use-cases/update-my-experience.use-case';
import { ProfilePhotoUseCase } from '../application/use-cases/profile-photo.use-case';
import { CollaboratorExperienceController } from './controllers/collaborator-experience.controller';
import { ProfilePhotoController } from './controllers/profile-photo.controller';
import { CollaboratorProfileController } from './controllers/collaborator-profile.controller';
import { CollaboratorSkillsController } from './controllers/collaborator-skills.controller';
import { PersistenceModule } from './persistence.module';
import { SecurityModule } from './security.module';
import { StorageModule } from './storage.module';

@Module({
  imports: [PersistenceModule, SecurityModule, StorageModule],
  controllers: [
    CollaboratorProfileController,
    CollaboratorSkillsController,
    CollaboratorExperienceController,
    ProfilePhotoController,
  ],
  providers: [
    AddMyCollaboratorSkillUseCase,
    CreateMyCollaboratorProfileUseCase,
    PersonAccountService,
    CreateMyExperienceUseCase,
    DeleteMyCollaboratorSkillUseCase,
    DeleteMyExperienceUseCase,
    UploadMyExperienceCertificateUseCase,
    DeleteMyExperienceCertificateUseCase,
    GetExperienceCertificateUseCase,
    GetMyCollaboratorProfileUseCase,
    ListMyCollaboratorSkillsUseCase,
    UpdateMyAvailabilityUseCase,
    UpdateMyCollaboratorProfileUseCase,
    UpdateMyCollaboratorSkillUseCase,
    UpdateMyExperienceUseCase,
    ProfilePhotoUseCase,
  ],
})
export class CollaboratorsModule {}
