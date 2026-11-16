// ============================================================================
// J&P TECHNICAL SERVICE - AUTH API (WEB)
// Registro con verificación documental (multipart), OTP y recuperación de
// clave. Espejo del flujo del móvil: mismo DTO, mismos fieldnames.
// ============================================================================

import { api } from './apiClient';

export interface IdentityFiles {
  dniFront?: File | null;
  dniBack?: File | null;
}

export interface CertificateInfo {
  titulo: string;
  institucion: string;
  nivel_prestigio: 'ALTO_PRESTIGIO' | 'OTRO_INSTITUTO';
}

export interface RegisterClientPayload {
  nombre_completo: string;
  correo: string;
  clave: string;
  f_nacimiento: string; // YYYY-MM-DD
  telefono: string;
  documento_entidad: string; // DNI
  files: IdentityFiles;
}

export interface RegisterTechnicianPayload {
  nombre_completo: string;
  correo: string;
  clave: string;
  f_nacimiento: string;
  telefono: string;
  documento_entidad: string;
  nivel_prestigio_academico: 'ALTO_PRESTIGIO' | 'OTRO_INSTITUTO' | 'EMPIRICO_SIN_CERTIFICADO';
  explicacion_experiencia?: string;
  especialidades: number[];
  certificado?: CertificateInfo;
  files: IdentityFiles & { certificado?: File | null };
}

export interface RegisterBranchPayload {
  nombre_completo: string; // representante
  correo: string;
  clave: string;
  telefono: string;
  nombre_sucursal: string;
  ruc: string;
  direccion: string;
  distrito: string;
  latitud?: number;
  longitud?: number;
  files: { fachada?: File | null; licencia?: File | null };
}

export interface VerifyCodeResponse {
  token: string;
  usuario: unknown;
}

/** Tipos de archivo permitidos por el backend (upload.middleware). */
const MIME_PERMITIDOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const MIME_PERMITIDOS_DOC = [...MIME_PERMITIDOS_IMAGEN, 'application/pdf'];
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function validateFile(file: File, acceptDocs = false): string | null {
  const permitidos = acceptDocs ? MIME_PERMITIDOS_DOC : MIME_PERMITIDOS_IMAGEN;
  if (!permitidos.includes(file.type)) {
    return acceptDocs
      ? 'Formato no permitido. Usa JPG, PNG, WEBP o PDF.'
      : 'Formato no permitido. Usa JPG, PNG o WEBP.';
  }
  if (file.size > MAX_FILE_SIZE) return 'El archivo supera el máximo de 5 MB.';
  return null;
}

function appendIfPresent(form: FormData, field: string, file: File | null | undefined) {
  if (file) form.append(field, file);
}

function baseIdentityFields(
  form: FormData,
  p: { nombre_completo: string; correo: string; clave: string; f_nacimiento: string; telefono: string; documento_entidad: string; tipo_di: string },
) {
  form.append('nombre_completo', p.nombre_completo.trim());
  form.append('correo', p.correo.trim());
  form.append('clave', p.clave);
  form.append('f_nacimiento', p.f_nacimiento);
  form.append('telefono', p.telefono.trim());
  form.append('tipo_di', p.tipo_di);
  form.append('documento_entidad', p.documento_entidad.trim());
}

export const authApi = {
  registerClient(payload: RegisterClientPayload) {
    const form = new FormData();
    baseIdentityFields(form, { ...payload, tipo_di: 'DNI' });
    appendIfPresent(form, 'foto_di_frontal', payload.files.dniFront);
    appendIfPresent(form, 'foto_di_dorsal', payload.files.dniBack);
    // postForm (no post): `api.post` serializa el body con JSON.stringify,
    // lo que convierte el FormData en "{}" y el backend recibe todos los
    // campos como undefined. El registro viaja como multipart.
    return api.postForm<{ message: string; codigo?: string }>('/auth/register/cliente', form);
  },

  registerTechnician(payload: RegisterTechnicianPayload) {
    const form = new FormData();
    baseIdentityFields(form, { ...payload, tipo_di: 'DNI' });
    form.append('nivel_prestigio_academico', payload.nivel_prestigio_academico);
    // El backend acepta CSV o JSON para especialidades (multipart → CSV).
    form.append('especialidades', payload.especialidades.join(','));
    if (payload.explicacion_experiencia?.trim()) {
      form.append('explicacion_experiencia', payload.explicacion_experiencia.trim());
    }
    // El backend construye el certificado desde `certificado_url` (archivo).
    // Si se adjunta archivo, no enviar el JSON: duplicar el fieldname rompe
    // la validación (espejo del comportamiento del móvil, donde el archivo
    // sobrescribe el campo JSON en el mapa del FormData).
    if (payload.certificado && !payload.files.certificado) {
      form.append('certificado', JSON.stringify(payload.certificado));
    }
    appendIfPresent(form, 'foto_di_frontal', payload.files.dniFront);
    appendIfPresent(form, 'foto_di_dorsal', payload.files.dniBack);
    appendIfPresent(form, 'certificado', payload.files.certificado);
    return api.postForm<{ message: string; codigo?: string }>('/auth/register/tecnico', form);
  },

  registerBranch(payload: RegisterBranchPayload) {
    const form = new FormData();
    // La sucursal se registra como persona jurídica; la fecha corresponde al
    // representante (misma convención que el móvil).
    baseIdentityFields(form, {
      nombre_completo: payload.nombre_completo,
      correo: payload.correo,
      clave: payload.clave,
      f_nacimiento: '1990-01-01',
      telefono: payload.telefono,
      documento_entidad: payload.ruc,
      tipo_di: 'RUC',
    });
    form.append('nombre_sucursal', payload.nombre_sucursal.trim());
    form.append('ruc', payload.ruc.trim());
    form.append('direccion', payload.direccion.trim());
    form.append('distrito', payload.distrito.trim());
    if (payload.latitud !== undefined) form.append('latitud', String(payload.latitud));
    if (payload.longitud !== undefined) form.append('longitud', String(payload.longitud));
    appendIfPresent(form, 'foto_fachada', payload.files.fachada);
    appendIfPresent(form, 'licencia_funcionamiento', payload.files.licencia);
    return api.postForm<{ message: string; codigo?: string }>('/auth/register/sucursal', form);
  },

  verifyCode(correo: string, codigo: string, tipo: 'REGISTRO' | 'RECUPERAR_CLAVE' = 'REGISTRO') {
    return api.post<VerifyCodeResponse>('/auth/verify-code', { correo, codigo, tipo });
  },

  forgotPassword(correo: string) {
    return api.post<{ message: string; codigo?: string }>('/auth/forgot-password', { correo });
  },

  resetPassword(correo: string, codigo: string, nueva_clave: string) {
    return api.post<{ message: string }>('/auth/reset-password', { correo, codigo, nueva_clave });
  },
};

export interface SpecialtyOption {
  id: number;
  nombre: string;
}

/** Catálogo real de especialidades para el registro de técnico. */
export function fetchSpecialties(): Promise<SpecialtyOption[]> {
  return api
    .get<{ especialidades: any[] }>('/services/especialidades')
    .then((res) =>
      (res.especialidades ?? []).map((e) => ({ id: Number(e.id), nombre: String(e.nombre) })),
    );
}
