import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { fileUrl } from '@shared/presentation/middlewares/upload.middleware';
import { NotFoundError, ForbiddenError } from '@shared/domain/errors/http.error';

export class AddServiceImagesUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(
    usuarioId: number,
    solicitudId: number,
    files: Express.Multer.File[]
  ): Promise<{ imagenes: string[] }> {
    const solicitud = await this.serviceRepository.getSolicitudById(solicitudId);
    if (!solicitud) throw new NotFoundError('Solicitud de servicio no encontrada.');
    if (solicitud.cliente?.id !== usuarioId) {
      throw new ForbiddenError('Solo el cliente dueño puede agregar fotos de la avería.');
    }
    if (['COMPLETADO', 'CANCELADO', 'ANULADO'].includes(solicitud.estado)) {
      throw new ForbiddenError('No se pueden agregar imágenes a un servicio cerrado.');
    }

    const urls = files.map(f => fileUrl(f.destination.split(/[\\/]/).slice(-1)[0], f.filename));
    await this.serviceRepository.addImagenes(solicitudId, urls);

    return { imagenes: urls };
  }
}
