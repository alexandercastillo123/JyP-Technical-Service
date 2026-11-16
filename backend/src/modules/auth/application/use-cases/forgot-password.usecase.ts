import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';
import { ForgotPasswordDto } from '../dtos/auth.dto';
import { EmailService } from '@shared/infrastructure/email.service';
import { generarCodigoVerificacion } from './register-client.usecase';

export class ForgotPasswordUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(dto: ForgotPasswordDto): Promise<{ message: string; codigo?: string }> {
    const usuario = await this.authRepository.findByEmail(dto.correo);

    if (!usuario) {
      // Respuesta genérica anti enumeración de correos
      return { message: 'Si el correo existe, recibirás instrucciones para recuperar tu contraseña.' };
    }

    const codigo = generarCodigoVerificacion();
    await this.authRepository.createPasswordResetCode(dto.correo, codigo);
    await EmailService.sendPasswordResetCode(usuario.correo, usuario.nombre_completo, codigo);

    return {
      message: 'Si el correo existe, recibirás instrucciones para recuperar tu contraseña.',
      codigo: process.env.NODE_ENV === 'development' ? codigo : undefined,
    };
  }
}
