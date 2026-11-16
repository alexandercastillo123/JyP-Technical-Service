import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { env } from '@config/env';
import { BadRequestError } from '@shared/domain/errors/http.error';

const ROOT = process.cwd();
const baseDir = path.isAbsolute(env.UPLOAD_DIR)
  ? env.UPLOAD_DIR
  : path.join(ROOT, env.UPLOAD_DIR);

const MIME_PERMITIDOS: Record<string, string[]> = {
  image: ['image/jpeg', 'image/png', 'image/webp'],
  documento: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
};

function ensureDir(sub: string): string {
  const dir = path.join(baseDir, sub);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function storage(subfolder: string): multer.StorageEngine {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, ensureDir(subfolder)),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const unique = `${Date.now()}_${Math.round(Math.random() * 1e9)}`;
      cb(null, `${subfolder}_${unique}${ext}`);
    },
  });
}

function fileFilter(kind: keyof typeof MIME_PERMITIDOS) {
  return (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (!MIME_PERMITIDOS[kind].includes(file.mimetype)) {
      cb(new BadRequestError(`Tipo de archivo no permitido (${file.mimetype}). Usa JPG, PNG, WEBP${kind === 'documento' ? ' o PDF' : ''}.`));
      return;
    }
    cb(null, true);
  };
}

function uploader(subfolder: string, kind: keyof typeof MIME_PERMITIDOS) {
  return multer({
    storage: storage(subfolder),
    fileFilter: fileFilter(kind),
    limits: { fileSize: 5 * 1024 * 1024 },
  });
}

/** URL pública que se guarda en base de datos y sirve express.static. */
export function fileUrl(subfolder: string, filename: string): string {
  return `/uploads/${subfolder}/${filename}`;
}

// Perfiles de upload por dominio
export const uploadIdentidad = uploader('identidad', 'image');
export const uploadCertificado = uploader('certificados', 'documento');
export const uploadSolicitud = uploader('solicitudes', 'image');
export const uploadAvatar = uploader('avatars', 'image');
export const uploadFachada = uploader('fachadas', 'image');
export const uploadEvidencia = uploader('evidencias', 'documento');

export const UPLOAD_BASE_DIR = baseDir;
