import bcrypt from 'bcryptjs';
import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { RegisterTechnicianDto } from '../dtos/auth.dto';
import { EmailService } from '@shared/infrastructure/email.service';
import { BadRequestError, ConflictError } from '@shared/domain/errors/http.error';
import { esMayorDeEdad, generarCodigoVerificacion } from './register-client.usecase';

export class RegisterTechnicianUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: RegisterTechnicianDto): Promise<{ message: string; codigo?: string }> {
    const fNacimiento = new Date(dto.f_nacimiento);
    if (!esMayorDeEdad(fNacimiento)) {
      throw new BadRequestError('Debes ser mayor de 18 años para registrarte en J&P.');
    }

    if (dto.nivel_prestigio_academico === 'EMPIRICO_SIN_CERTIFICADO') {
      const explicacion = (dto.explicacion_experiencia || '').trim();
      if (explicacion.length < 20) {
        throw new BadRequestError(
          'Como técnico empírico debes justificar tu experiencia con al menos 20 caracteres.'
        );
      }
    }

    const existing = await this.authRepository.findByEmail(dto.correo);
    if (existing) {
      throw new ConflictError('El correo ya está registrado.');
    }

    const hashedClave = await bcrypt.hash(dto.clave, 10);

    const usuario = await this.authRepository.createTecnico({
      correo: dto.correo,
      clave: hashedClave,
      nombre_completo: dto.nombre_completo,
      f_nacimiento: fNacimiento,
      telefono: dto.telefono,
      tipo_di: dto.tipo_di,
      documento_entidad: dto.documento_entidad,
      foto_di_frontal_url: dto.foto_di_frontal_url,
      foto_di_dorsal_url: dto.foto_di_dorsal_url,
      nivel_prestigio_academico: dto.nivel_prestigio_academico,
      explicacion_experiencia: dto.explicacion_experiencia,
      especialidades: dto.especialidades,
      certificado: dto.certificado,
    });

    const codigo = generarCodigoVerificacion();
    await this.authRepository.createVerificationCode(usuario.id, codigo, 'REGISTRO');
    await EmailService.sendVerificationCode(usuario.correo, usuario.nombre_completo, codigo);

    return {
      message: 'Técnico registrado. Revisa tu correo para el código de verificación. Tu perfil quedará pendiente de aprobación del administrador.',
      codigo: process.env.NODE_ENV === 'development' ? codigo : undefined,
    };
  }
}
