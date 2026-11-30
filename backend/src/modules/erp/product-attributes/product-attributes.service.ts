import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ProductAttribute } from './product-attribute.entity';
import { Category } from '../categories/category.entity';

@Injectable()
export class ProductAttributesService {
  constructor(
    @InjectRepository(ProductAttribute)
    private readonly attributeRepository: Repository<ProductAttribute>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async findAll(query: { search?: string; active?: boolean; category_id?: string }) {
    const qb = this.attributeRepository
      .createQueryBuilder('attr')
      .leftJoinAndSelect('attr.categories', 'category');

    if (query.search) {
      qb.andWhere('attr.name LIKE :search', { search: `%${query.search}%` });
    }

    if (query.active !== undefined) {
      qb.andWhere('attr.active = :active', { active: String(query.active) === 'true' });
    }

    if (query.category_id) {
      qb.andWhere('(category.id = :catId OR category.id IS NULL)', { catId: query.category_id });
    }

    qb.orderBy('attr.name', 'ASC');
    const data = await qb.getMany();
    return { data };
  }

  async findOne(id: string) {
    const attr = await this.attributeRepository.findOne({
      where: { id },
      relations: ['categories'],
    });
    if (!attr) throw new NotFoundException('Atributo não encontrado.');
    return attr;
  }

  async create(data: {
    name: string;
    type: string;
    options?: string[];
    required?: boolean;
    differentiate_stock?: boolean;
    per_unit?: boolean;
    active?: boolean;
    category_ids?: string[];
  }) {
    let categories: Category[] = [];
    if (data.category_ids && data.category_ids.length > 0) {
      categories = await this.categoryRepository.findBy({ id: In(data.category_ids) });
    }

    const attr = this.attributeRepository.create({
      name: data.name,
      type: data.type,
      options: data.options || null,
      required: data.required || false,
      differentiateStock: data.differentiate_stock || false,
      perUnit: data.per_unit || false,
      active: data.active !== undefined ? data.active : true,
      categories,
    });

    return this.attributeRepository.save(attr);
  }

  async update(
    id: string,
    data: {
      name?: string;
      type?: string;
      options?: string[];
      required?: boolean;
      differentiate_stock?: boolean;
      per_unit?: boolean;
      active?: boolean;
      category_ids?: string[];
    },
  ) {
    const attr = await this.findOne(id);
    if (data.name !== undefined) attr.name = data.name;
    if (data.type !== undefined) attr.type = data.type;
    if (data.options !== undefined) attr.options = data.options;
    if (data.required !== undefined) attr.required = data.required;
    if (data.differentiate_stock !== undefined) attr.differentiateStock = data.differentiate_stock;
    if (data.per_unit !== undefined) attr.perUnit = data.per_unit;
    if (data.active !== undefined) attr.active = data.active;

    if (data.category_ids !== undefined) {
      if (data.category_ids.length > 0) {
        attr.categories = await this.categoryRepository.findBy({ id: In(data.category_ids) });
      } else {
        attr.categories = [];
      }
    }

    return this.attributeRepository.save(attr);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.attributeRepository.softDelete(id);
    return { success: true };
  }
}
