import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { Categoria, Especialidad } from '../../domain/entities/service-request.entity';

export class GetCategoriesUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(): Promise<{ categorias: Categoria[] }> {
    const categorias = await this.serviceRepository.getCategorias();
    return { categorias };
  }
}

export class GetEspecialidadesUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(categoria_id?: number): Promise<{ especialidades: Especialidad[] }> {
    const especialidades = await this.serviceRepository.getEspecialidades(categoria_id);
    return { especialidades };
  }
}
