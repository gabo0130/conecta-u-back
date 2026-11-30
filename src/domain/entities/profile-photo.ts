import { detectCertificateMimeType } from './experience-certificate';

/**
 * v2.3 (F3, RF3): foto de perfil de la persona. JPG o PNG de hasta 2 MB, validada por su
 * contenido (firma del archivo) como los certificados, y guardada en el almacenamiento privado
 * (RT16). No va en reportes ni en correos.
 */
export const PHOTO_MAX_SIZE_MB = 2;
export const PHOTO_MAX_SIZE_BYTES = PHOTO_MAX_SIZE_MB * 1024 * 1024;

export const PHOTO_MIME_TYPES = ['image/png', 'image/jpeg'] as const;
export type PhotoMimeType = (typeof PHOTO_MIME_TYPES)[number];

/** Tipo real de la imagen por su firma; `null` si no es PNG ni JPEG (un PDF tampoco vale). */
export function detectPhotoMimeType(content: Buffer): PhotoMimeType | null {
  const mimeType = detectCertificateMimeType(content);
  return mimeType === 'image/png' || mimeType === 'image/jpeg'
    ? mimeType
    : null;
}

/** Clave del objeto: la genera el sistema; un nombre nuevo por foto evita servir una vieja. */
export function photoStorageKey(
  collaboratorId: string,
  uniqueId: string,
  mimeType: PhotoMimeType,
): string {
  const extension = mimeType === 'image/png' ? 'png' : 'jpg';
  return `profile-photos/${collaboratorId}/${uniqueId}.${extension}`;
}
