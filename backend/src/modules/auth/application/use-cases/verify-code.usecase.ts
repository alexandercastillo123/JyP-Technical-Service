import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { VerifyCodeDto } from '../dtos/auth.dto';
import { JwtService } from '@shared/infrastructure/jwt.service';
import { UnauthorizedError } from '@shared/domain/errors/http.error';

export class VerifyCodeUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: VerifyCodeDto): Promise<{ token: string; usuario: any }> {
    const usuario = await this.authRepository.verifyCode(dto.correo, dto.codigo, dto.tipo);

    if (!usuario) {
      throw new UnauthorizedError('Código inválido, expirado o con demasiados intentos.');
    }

    if (dto.tipo === 'REGISTRO') {
      await this.authRepository.updateVerifiedStatus(usuario.id);
    }

    // Regla de negocio: técnico y sucursal externa quedan habilitados solo
    // tras la aprobación del administrador; verificar el correo no basta.
    if (dto.tipo === 'REGISTRO') {
      const revision = await this.authRepository.findByEmail(dto.correo);
      if (
        revision &&
        (revision.rol === 'tecnico' || revision.rol === 'sucursal') &&
        revision.estado_revision_admin === 'PENDIENTE'
      ) {
        throw new UnauthorizedError(
          'Tu perfil está pendiente de aprobación del administrador. Te notificaremos por correo cuando puedas ingresar.'
        );
      }
    }

    const profile = await this.authRepository.getProfile(usuario.id);
    const token = JwtService.sign({ id: usuario.id, correo: usuario.correo, rol: usuario.rol });

    return { token, usuario: profile };
  }
}
