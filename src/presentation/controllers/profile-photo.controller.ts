import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Put,
  Req,
  Res,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  type PhotoFile,
  ProfilePhotoUseCase,
} from '../../application/use-cases/profile-photo.use-case';
import { PHOTO_MAX_SIZE_BYTES } from '../../domain/entities/profile-photo';
import { PhotoTooLargeFilter } from '../filters/photo-too-large.filter';
import { Authorize } from '../guards/authorization.decorator';
import { AuthorizationGuard } from '../guards/authorization.guard';
import type { AuthenticatedRequest } from '../guards/jwt-auth.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { UuidParamPipe } from '../pipes/uuid-param.pipe';

const PHOTO_UPLOAD = FileInterceptor('file', {
  limits: { fileSize: PHOTO_MAX_SIZE_BYTES, files: 1 },
});

/**
 * La imagen se sirve con su tipo real, sin que el navegador adivine otro (`nosniff`), y con una
 * caché privada corta: cada foto nueva tiene otra fecha y el front la pide con ella.
 */
function sendPhoto(res: Response, photo: PhotoFile): void {
  res.set({
    'Content-Type': photo.mimeType,
    'Content-Length': String(photo.content.length),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cache-Control': 'private, max-age=300',
  });
  res.send(photo.content);
}

/** v2.3 (F3, RF3 y RF11): foto de perfil en el almacenamiento privado (RT16). */
@UseGuards(JwtAuthGuard, AuthorizationGuard)
@Controller()
export class ProfilePhotoController {
  constructor(private readonly photos: ProfilePhotoUseCase) {}

  /** Multipart con el campo `file` (JPG o PNG, máx. 2 MB). Reemplaza la anterior. */
  @Put('collaborators/me/photo')
  @Authorize({ anyOfRoles: ['COLABORADOR', 'LIDER'] })
  @UseFilters(PhotoTooLargeFilter)
  @UseInterceptors(PHOTO_UPLOAD)
  upload(
    @Req() request: AuthenticatedRequest,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.photos.uploadMine(
      request.user!.userId,
      file && { buffer: file.buffer },
    );
  }

  @Get('collaborators/me/photo')
  @Authorize({ anyOfRoles: ['COLABORADOR', 'LIDER'] })
  async getMine(@Req() request: AuthenticatedRequest, @Res() res: Response) {
    sendPhoto(res, await this.photos.getMine(request.user!.userId));
  }

  @HttpCode(204)
  @Delete('collaborators/me/photo')
  @Authorize({ anyOfRoles: ['COLABORADOR', 'LIDER'] })
  deleteMine(@Req() request: AuthenticatedRequest) {
    return this.photos.deleteMine(request.user!.userId);
  }

  /** ADMIN: cualquiera; LIDER: solo de una persona que le fue recomendada. */
  @Get('collaborators/:id/photo')
  @Authorize({ anyOfRoles: ['ADMIN', 'LIDER', 'COLABORADOR'] })
  async getOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', UuidParamPipe) id: string,
    @Res() res: Response,
  ) {
    const { userId, role } = request.user!;
    sendPhoto(res, await this.photos.getFor({ userId, role }, id));
  }

  @HttpCode(204)
  @Delete('admin/collaborators/:id/photo')
  @Authorize({ anyOfRoles: ['ADMIN'] })
  deleteByAdmin(@Param('id', UuidParamPipe) id: string) {
    return this.photos.deleteByAdmin(id);
  }
}
