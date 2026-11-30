import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Brand } from './brand.entity';

@Injectable()
export class BrandsService {
  constructor(
    @InjectRepository(Brand)
    private readonly brandRepository: Repository<Brand>,
  ) {}

  async findAll(query: { search?: string; active?: boolean }) {
    const qb = this.brandRepository.createQueryBuilder('brand');
    if (query.search) {
      qb.andWhere('brand.name LIKE :search', { search: `%${query.search}%` });
    }
    if (query.active !== undefined) {
      qb.andWhere('brand.active = :active', { active: String(query.active) === 'true' });
    }
    qb.orderBy('brand.name', 'ASC');
    const data = await qb.getMany();
    return { data };
  }

  async findOne(id: string) {
    const brand = await this.brandRepository.findOne({ where: { id } });
    if (!brand) throw new NotFoundException('Marca não encontrada.');
    return brand;
  }

  async create(data: { name: string; active?: boolean }) {
    const brand = this.brandRepository.create({
      name: data.name,
      active: data.active !== undefined ? data.active : true,
    });
    return this.brandRepository.save(brand);
  }

  async update(id: string, data: { name?: string; active?: boolean }) {
    const brand = await this.findOne(id);
    if (data.name !== undefined) brand.name = data.name;
    if (data.active !== undefined) brand.active = data.active;
    return this.brandRepository.save(brand);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.brandRepository.softDelete(id);
    return { success: true };
  }
}
