import { Usuario, UsuarioConPerfil, CertificadoTecnico } from '../entities/user.entity';

export interface CreateClienteData {
  correo: string;
  clave: string;
  nombre_completo: string;
  f_nacimiento: Date;
  telefono: string;
  tipo_di: string;
  documento_entidad: string;
  foto_di_frontal_url?: string;
  foto_di_dorsal_url?: string;
}

export interface CreateTecnicoData extends CreateClienteData {
  nivel_prestigio_academico: string;
  explicacion_experiencia?: string;
  especialidades: number[];
  certificado?: {
    titulo: string;
    institucion: string;
    nivel_prestigio: string;
    documento_url: string;
    fecha_emision?: string;
  };
}

export interface CreateSucursalData extends CreateClienteData {
  nombre_sucursal: string;
  ruc: string;
  direccion: string;
  distrito: string;
  latitud: number;
  longitud: number;
  foto_fachada_url?: string;
  licencia_funcionamiento_url?: string;
}

export interface IAuthRepository {
  findByEmail(correo: string): Promise<Usuario | null>;
  findById(id: number): Promise<Usuario | null>;
  createCliente(data: CreateClienteData): Promise<Usuario>;
  createTecnico(data: CreateTecnicoData): Promise<Usuario>;
  createSucursal(data: CreateSucursalData): Promise<Usuario>;
  createVerificationCode(usuario_id: number, codigo: string, tipo?: 'REGISTRO' | 'RECUPERAR_CLAVE'): Promise<void>;
  verifyCode(correo: string, codigo: string, tipo: 'REGISTRO' | 'RECUPERAR_CLAVE'): Promise<Usuario | null>;
  updateVerifiedStatus(usuario_id: number): Promise<void>;
  updatePassword(usuario_id: number, hashedClave: string): Promise<void>;
  createPasswordResetCode(correo: string, codigo: string): Promise<void>;
  getProfile(id: number): Promise<UsuarioConPerfil | null>;
  toggleDarkMode(usuario_id: number, modo_oscuro: boolean): Promise<boolean>;
  updateUserLocation(usuario_id: number, latitud: number, longitud: number): Promise<void>;
  updateProfile(
    usuario_id: number,
    data: { nombre_completo?: string; telefono?: string; avatar_url?: string; direccion?: string; distrito?: string }
  ): Promise<Usuario>;
}
