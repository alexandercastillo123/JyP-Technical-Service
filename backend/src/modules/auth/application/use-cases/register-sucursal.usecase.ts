import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { RegisterSucursalDto } from '../dtos/auth.dto';
import { EmailService } from '@shared/infrastructure/email.service';
import { ConflictError } from '@shared/domain/errors/http.error';
import { esMayorDeEdad, generarCodigoVerificacion } from './register-client.usecase';
import bcrypt from 'bcryptjs';
import { BadRequestError } from '@shared/domain/errors/http.error';

export class RegisterSucursalUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: RegisterSucursalDto): Promise<{ message: string; codigo?: string }> {
    const fNacimiento = new Date(dto.f_nacimiento);
    if (!esMayorDeEdad(fNacimiento)) {
      throw new BadRequestError('El representante de la sucursal debe ser mayor de 18 años.');
    }

    const existing = await this.authRepository.findByEmail(dto.correo);
    if (existing) {
      throw new ConflictError('El correo ya está registrado.');
    }

    const hashedClave = await bcrypt.hash(dto.clave, 10);

    const usuario = await this.authRepository.createSucursal({
      correo: dto.correo,
      clave: hashedClave,
      nombre_completo: dto.nombre_completo,
      f_nacimiento: fNacimiento,
      telefono: dto.telefono,
      tipo_di: dto.tipo_di,
      documento_entidad: dto.documento_entidad,
      nombre_sucursal: dto.nombre_sucursal,
      ruc: dto.ruc,
      direccion: dto.direccion,
      distrito: dto.distrito,
      latitud: dto.latitud,
      longitud: dto.longitud,
      foto_fachada_url: dto.foto_fachada_url,
      licencia_funcionamiento_url: dto.licencia_funcionamiento_url,
    });

    const codigo = generarCodigoVerificacion();
    await this.authRepository.createVerificationCode(usuario.id, codigo, 'REGISTRO');
    await EmailService.sendVerificationCode(usuario.correo, dto.nombre_sucursal, codigo);

    return {
      message: 'Sucursal registrada. Revisa tu correo para el código de verificación. La tienda quedará pendiente de aprobación del administrador.',
      codigo: process.env.NODE_ENV === 'development' ? codigo : undefined,
    };
  }
}
