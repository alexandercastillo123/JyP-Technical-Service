import bcrypt from 'bcryptjs';
import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { LoginDto } from '../dtos/auth.dto';
import { JwtService } from '@shared/infrastructure/jwt.service';
import { UnauthorizedError } from '@shared/domain/errors/http.error';

export class LoginUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: LoginDto): Promise<{ token: string; usuario: any }> {
    const usuario = await this.authRepository.findByEmail(dto.correo);

    if (!usuario || !usuario.es_verificado || !usuario.estado) {
      throw new UnauthorizedError('Credenciales inválidas o cuenta no verificada.');
    }

    if (usuario.estado_revision_admin === 'RECHAZADO') {
      throw new UnauthorizedError(
        `Tu perfil fue rechazado por el administrador.${usuario.motivo_rechazo_admin ? ' Motivo: ' + usuario.motivo_rechazo_admin : ''}`
      );
    }

    // Técnicos y sucursales externas requieren aprobación explícita del
    // administrador antes de operar; el cliente entra directo tras el OTP.
    if (
      (usuario.rol === 'tecnico' || usuario.rol === 'sucursal') &&
      usuario.estado_revision_admin === 'PENDIENTE'
    ) {
      throw new UnauthorizedError(
        'Tu perfil está pendiente de aprobación del administrador. Te notificaremos por correo cuando puedas ingresar.'
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.clave, usuario.clave);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Credenciales inválidas.');
    }

    const token = JwtService.sign({
      id: usuario.id,
      correo: usuario.correo,
      rol: usuario.rol,
    });

    const profile = await this.authRepository.getProfile(usuario.id);

    return { token, usuario: profile };
  }
}
