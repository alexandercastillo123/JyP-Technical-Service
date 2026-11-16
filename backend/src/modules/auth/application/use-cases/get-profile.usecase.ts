import { IAuthRepository } from '../../domain/interfaces/auth-repository.interface';

export class GetProfileUseCase {
  constructor(private authRepository: IAuthRepository) {}

  async execute(usuarioId: number): Promise<any> {
    const profile = await this.authRepository.getProfile(usuarioId);
    if (!profile) {
      throw { statusCode: 404, message: 'Usuario no encontrado.' };
    }

    const { clave, ...safeProfile } = profile as any;
    return safeProfile;
  }
}
