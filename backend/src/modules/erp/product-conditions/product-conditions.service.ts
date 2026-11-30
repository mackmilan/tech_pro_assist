import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductCondition } from './product-condition.entity';

@Injectable()
export class ProductConditionsService {
  constructor(
    @InjectRepository(ProductCondition)
    private readonly conditionRepository: Repository<ProductCondition>,
  ) {}

  async findAll(query: { search?: string; active?: boolean }) {
    const qb = this.conditionRepository.createQueryBuilder('condition');
    if (query.search) {
      qb.andWhere('condition.name LIKE :search', { search: `%${query.search}%` });
    }
    if (query.active !== undefined) {
      qb.andWhere('condition.active = :active', { active: String(query.active) === 'true' });
    }
    qb.orderBy('condition.name', 'ASC');
    const data = await qb.getMany();
    return { data };
  }

  async findOne(id: string) {
    const condition = await this.conditionRepository.findOne({ where: { id } });
    if (!condition) throw new NotFoundException('Condição não encontrada.');
    return condition;
  }

  async create(data: { name: string; active?: boolean }) {
    const condition = this.conditionRepository.create({
      name: data.name,
      active: data.active !== undefined ? data.active : true,
    });
    return this.conditionRepository.save(condition);
  }

  async update(id: string, data: { name?: string; active?: boolean }) {
    const condition = await this.findOne(id);
    if (data.name !== undefined) condition.name = data.name;
    if (data.active !== undefined) condition.active = data.active;
    return this.conditionRepository.save(condition);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.conditionRepository.softDelete(id);
    return { success: true };
  }
}
