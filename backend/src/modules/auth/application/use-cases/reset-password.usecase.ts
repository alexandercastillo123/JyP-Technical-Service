import bcrypt from 'bcryptjs';
import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { ResetPasswordDto } from '../dtos/auth.dto';
import { UnauthorizedError } from '@shared/domain/errors/http.error';

export class ResetPasswordUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: ResetPasswordDto): Promise<{ message: string }> {
    // El código de recuperación se valida y consume en un solo paso
    const usuario = await this.authRepository.verifyCode(dto.correo, dto.codigo, 'RECUPERAR_CLAVE');

    if (!usuario) {
      throw new UnauthorizedError('Código inválido o expirado. Solicita uno nuevo.');
    }

    const hashedClave = await bcrypt.hash(dto.nueva_clave, 10);
    await this.authRepository.updatePassword(usuario.id, hashedClave);

    return { message: 'Contraseña actualizada con éxito. Ya puedes iniciar sesión.' };
  }
}
