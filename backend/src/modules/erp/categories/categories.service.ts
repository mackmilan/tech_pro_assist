import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async findAll(query: { search?: string; parent_id?: string; all?: boolean }) {
    const qb = this.categoryRepository
      .createQueryBuilder('category')
      .leftJoinAndSelect('category.parent', 'parent')
      .leftJoinAndSelect('category.children', 'children');

    if (query.search) {
      qb.andWhere('category.name LIKE :search', { search: `%${query.search}%` });
    }

    if (query.parent_id !== undefined) {
      if (query.parent_id === 'null' || query.parent_id === '') {
        qb.andWhere('category.parentId IS NULL');
      } else {
        qb.andWhere('category.parentId = :parentId', { parentId: query.parent_id });
      }
    }

    qb.orderBy('category.name', 'ASC');

    const data = await qb.getMany();
    return { data };
  }

  async findOne(id: string) {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });
    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }
    return category;
  }

  async create(data: { name: string; parent_id?: string | null }) {
    const category = this.categoryRepository.create({
      name: data.name,
      parentId: data.parent_id || null,
    });
    return this.categoryRepository.save(category);
  }

  async update(id: string, data: { name?: string; parent_id?: string | null }) {
    const category = await this.findOne(id);
    if (data.name !== undefined) category.name = data.name;
    if (data.parent_id !== undefined) category.parentId = data.parent_id || null;
    return this.categoryRepository.save(category);
  }

  async remove(id: string) {
    const category = await this.findOne(id);
    await this.categoryRepository.softDelete(id);
    return { success: true };
  }
}
