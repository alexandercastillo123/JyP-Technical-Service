import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { EstimatePriceQueryDto } from '../dtos/service.dto';
import { PriceEstimationResult } from '../../domain/entities/service-request.entity';

export class EstimatePriceUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(params: EstimatePriceQueryDto): Promise<PriceEstimationResult> {
    return this.serviceRepository.estimatePrice(params);
  }
}
