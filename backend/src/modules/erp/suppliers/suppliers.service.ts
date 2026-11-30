import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier } from './supplier.entity';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier)
    private readonly supplierRepository: Repository<Supplier>,
  ) {}

  async findAll(query: { search?: string }) {
    const qb = this.supplierRepository.createQueryBuilder('supplier');
    if (query.search) {
      qb.andWhere(
        '(supplier.name LIKE :search OR supplier.document LIKE :search OR supplier.email LIKE :search OR supplier.phone LIKE :search)',
        { search: `%${query.search}%` },
      );
    }
    qb.orderBy('supplier.name', 'ASC');
    const data = await qb.getMany();
    return { data };
  }

  async findOne(id: string) {
    const supplier = await this.supplierRepository.findOne({ where: { id } });
    if (!supplier) throw new NotFoundException('Fornecedor não encontrado.');
    return supplier;
  }

  async create(data: { name: string; document?: string; email?: string; phone?: string }) {
    const supplier = this.supplierRepository.create(data);
    return this.supplierRepository.save(supplier);
  }

  async update(id: string, data: Partial<Supplier>) {
    const supplier = await this.findOne(id);
    Object.assign(supplier, data);
    return this.supplierRepository.save(supplier);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.supplierRepository.softDelete(id);
    return { success: true };
  }
}
