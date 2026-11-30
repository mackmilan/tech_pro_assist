import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductFiscalAttribute } from '../products/product-fiscal-attribute.entity';

@Injectable()
export class ProductFiscalAttributesService {
  constructor(
    @InjectRepository(ProductFiscalAttribute)
    private readonly fiscalRepository: Repository<ProductFiscalAttribute>,
  ) {}

  async findAll(query: { target_type?: string; search?: string }) {
    const qb = this.fiscalRepository
      .createQueryBuilder('pfa')
      .leftJoinAndSelect('pfa.product', 'product')
      .leftJoinAndSelect('pfa.category', 'category');

    if (query.target_type) {
      qb.andWhere('pfa.targetType = :tt', { tt: query.target_type });
    }

    if (query.search) {
      qb.andWhere(
        '(product.name LIKE :search OR category.name LIKE :search OR pfa.ncm LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    const data = await qb.getMany();
    return { data };
  }

  async findOne(id: string) {
    const pfa = await this.fiscalRepository.findOne({
      where: { id },
      relations: ['product', 'category'],
    });
    if (!pfa) throw new NotFoundException('Atributo fiscal não encontrado.');
    return pfa;
  }

  async create(data: Partial<ProductFiscalAttribute>) {
    const pfa = this.fiscalRepository.create(data);
    return this.fiscalRepository.save(pfa);
  }

  async update(id: string, data: Partial<ProductFiscalAttribute>) {
    const pfa = await this.findOne(id);
    Object.assign(pfa, data);
    return this.fiscalRepository.save(pfa);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.fiscalRepository.softDelete(id);
    return { success: true };
  }
}
