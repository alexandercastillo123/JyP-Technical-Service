import bcrypt from 'bcryptjs';
import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { RegisterClientDto } from '../dtos/auth.dto';
import { EmailService } from '@shared/infrastructure/email.service';
import { BadRequestError, ConflictError } from '@shared/domain/errors/http.error';

export function esMayorDeEdad(fNacimiento: Date): boolean {
  const hoy = new Date();
  let edad = hoy.getFullYear() - fNacimiento.getFullYear();
  const m = hoy.getMonth() - fNacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fNacimiento.getDate())) edad--;
  return edad >= 18;
}

export function generarCodigoVerificacion(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export class RegisterClientUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: RegisterClientDto): Promise<{ message: string; codigo?: string }> {
    const fNacimiento = new Date(dto.f_nacimiento);
    if (!esMayorDeEdad(fNacimiento)) {
      throw new BadRequestError('Debes ser mayor de 18 años para registrarte en J&P.');
    }

    const existing = await this.authRepository.findByEmail(dto.correo);
    if (existing) {
      throw new ConflictError('El correo ya está registrado.');
    }

    const hashedClave = await bcrypt.hash(dto.clave, 10);

    const usuario = await this.authRepository.createCliente({
      correo: dto.correo,
      clave: hashedClave,
      nombre_completo: dto.nombre_completo,
      f_nacimiento: fNacimiento,
      telefono: dto.telefono,
      tipo_di: dto.tipo_di,
      documento_entidad: dto.documento_entidad,
      foto_di_frontal_url: dto.foto_di_frontal_url,
      foto_di_dorsal_url: dto.foto_di_dorsal_url,
    });

    const codigo = generarCodigoVerificacion();
    await this.authRepository.createVerificationCode(usuario.id, codigo, 'REGISTRO');
    await EmailService.sendVerificationCode(usuario.correo, usuario.nombre_completo, codigo);

    return {
      message: 'Cliente registrado. Revisa tu correo para el código de verificación.',
      codigo: process.env.NODE_ENV === 'development' ? codigo : undefined,
    };
  }
}
