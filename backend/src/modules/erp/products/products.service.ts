import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { ProductFiscalAttribute } from './product-fiscal-attribute.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductFiscalAttribute)
    private readonly fiscalRepository: Repository<ProductFiscalAttribute>,
  ) {}

  async findAll(query: {
    search?: string;
    category_id?: string;
    brand_id?: string;
    active?: boolean;
    is_supply?: boolean;
    page?: number;
    per_page?: number;
    all?: boolean;
  }) {
    if (query.all) {
      const qb = this.productRepository
        .createQueryBuilder('p')
        .leftJoinAndSelect('p.category', 'category')
        .leftJoinAndSelect('p.brand', 'brand')
        .where('p.active = :active', { active: true })
        .orderBy('p.name', 'ASC');
      const data = await qb.getMany();
      return { data };
    }

    const page = Number(query.page) || 1;
    const perPage = Number(query.per_page) || 20;
    const qb = this.productRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'category')
      .leftJoinAndSelect('p.brand', 'brand')
      .leftJoinAndSelect('p.fiscalAttributes', 'fiscal');

    if (query.search) {
      qb.andWhere(
        '(p.name LIKE :search OR p.sku LIKE :search OR p.barcode LIKE :search OR p.description LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.category_id) {
      qb.andWhere('p.categoryId = :categoryId', { categoryId: query.category_id });
    }

    if (query.brand_id) {
      qb.andWhere('p.brandId = :brandId', { brandId: query.brand_id });
    }

    if (query.active !== undefined) {
      qb.andWhere('p.active = :active', { active: String(query.active) === 'true' });
    }

    if (query.is_supply !== undefined) {
      qb.andWhere('p.isSupply = :isSupply', { isSupply: String(query.is_supply) === 'true' });
    }

    qb.orderBy('p.createdAt', 'DESC')
      .skip((page - 1) * perPage)
      .take(perPage);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      perPage,
      lastPage: Math.ceil(total / perPage),
    };
  }

  async findOne(id: string) {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category', 'brand', 'fiscalAttributes'],
    });
    if (!product) throw new NotFoundException('Produto não encontrado.');
    return product;
  }

  async findByBarcodeOrSku(code: string) {
    return this.productRepository.findOne({
      where: [{ barcode: code }, { sku: code }],
      relations: ['category', 'brand', 'fiscalAttributes'],
    });
  }

  async create(data: {
    sku?: string;
    barcode?: string | null;
    name: string;
    categoryId?: string | null;
    brandId?: string | null;
    description?: string | null;
    salePrice?: number;
    costPrice?: number;
    isSupply?: boolean;
    active?: boolean;
    fiscal?: any;
  }) {
    const sku = data.sku || this.generateSku(data.name);
    const existing = await this.productRepository.findOne({ where: { sku } });
    if (existing) {
      throw new ConflictException(`SKU "${sku}" já está em uso.`);
    }

    const product = this.productRepository.create({
      sku,
      barcode: data.barcode || null,
      name: data.name,
      categoryId: data.categoryId || null,
      brandId: data.brandId || null,
      description: data.description || null,
      salePrice: Number(data.salePrice) || 0,
      costPrice: Number(data.costPrice) || 0,
      isSupply: Boolean(data.isSupply),
      active: data.active !== undefined ? data.active : true,
    });

    const saved = await this.productRepository.save(product);

    if (data.fiscal) {
      const fiscal = this.fiscalRepository.create({
        productId: saved.id,
        targetType: 'product',
        ...data.fiscal,
      });
      await this.fiscalRepository.save(fiscal);
    }

    return this.findOne(saved.id);
  }

  async update(id: string, data: any) {
    const product = await this.findOne(id);

    if (data.sku && data.sku !== product.sku) {
      const existing = await this.productRepository.findOne({ where: { sku: data.sku } });
      if (existing && existing.id !== id) {
        throw new ConflictException(`SKU "${data.sku}" já está em uso.`);
      }
      product.sku = data.sku;
    }

    if (data.name !== undefined) product.name = data.name;
    if (data.barcode !== undefined) product.barcode = data.barcode || null;
    if (data.categoryId !== undefined) product.categoryId = data.categoryId || null;
    if (data.brandId !== undefined) product.brandId = data.brandId || null;
    if (data.description !== undefined) product.description = data.description || null;
    if (data.salePrice !== undefined) product.salePrice = Number(data.salePrice);
    if (data.costPrice !== undefined) product.costPrice = Number(data.costPrice);
    if (data.isSupply !== undefined) product.isSupply = Boolean(data.isSupply);
    if (data.active !== undefined) product.active = Boolean(data.active);

    await this.productRepository.save(product);

    if (data.fiscal) {
      let fiscal = await this.fiscalRepository.findOne({ where: { productId: id } });
      if (!fiscal) {
        fiscal = this.fiscalRepository.create({ productId: id, targetType: 'product' });
      }
      Object.assign(fiscal, data.fiscal);
      await this.fiscalRepository.save(fiscal);
    }

    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.productRepository.softDelete(id);
    return { success: true };
  }

  async importProducts(items: any[]) {
    let imported = 0;
    let updated = 0;
    const errors: string[] = [];

    for (const [idx, item] of items.entries()) {
      try {
        if (!item.name) {
          errors.push(`Linha ${idx + 1}: Nome do produto é obrigatório.`);
          continue;
        }

        const sku = item.sku || this.generateSku(item.name);
        const existing = await this.productRepository.findOne({ where: { sku } });

        if (existing) {
          await this.update(existing.id, item);
          updated++;
        } else {
          await this.create({ ...item, sku });
          imported++;
        }
      } catch (err: any) {
        errors.push(`Linha ${idx + 1}: ${err.message}`);
      }
    }

    return { imported, updated, errors };
  }

  private generateSku(name: string): string {
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .substring(0, 4);
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `${slug || 'PROD'}-${rand}`;
  }
}
