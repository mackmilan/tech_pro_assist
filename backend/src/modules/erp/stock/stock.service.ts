import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { StockLocation } from './stock-location.entity';
import { Stock } from './stock.entity';
import { StockItem } from './stock-item.entity';
import { StockItemAttributeValue } from './stock-item-attribute-value.entity';
import { StockUnit } from './stock-unit.entity';
import { StockMovement } from './stock-movement.entity';
import { Product } from '../products/product.entity';
import { Branch } from '../../branches/entities/branch.entity';

@Injectable()
export class StockService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(StockLocation)
    private readonly locationRepo: Repository<StockLocation>,
    @InjectRepository(Stock)
    private readonly stockRepo: Repository<Stock>,
    @InjectRepository(StockItem)
    private readonly stockItemRepo: Repository<StockItem>,
    @InjectRepository(StockItemAttributeValue)
    private readonly attributeValueRepo: Repository<StockItemAttributeValue>,
    @InjectRepository(StockUnit)
    private readonly stockUnitRepo: Repository<StockUnit>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Branch)
    private readonly branchRepo: Repository<Branch>,
  ) {}

  // ----------------- STOCK LOCATIONS -----------------
  async findAllLocations(query: { branch_id?: string; search?: string }) {
    const qb = this.locationRepo.createQueryBuilder('loc').leftJoinAndSelect('loc.branch', 'branch');
    if (query.branch_id) {
      qb.andWhere('loc.branchId = :branchId', { branchId: query.branch_id });
    }
    if (query.search) {
      qb.andWhere('(loc.name LIKE :search OR loc.code LIKE :search)', { search: `%${query.search}%` });
    }
    qb.orderBy('loc.name', 'ASC');
    const data = await qb.getMany();
    return { data };
  }

  async findLocation(id: string) {
    const loc = await this.locationRepo.findOne({ where: { id }, relations: ['branch'] });
    if (!loc) throw new NotFoundException('Localização não encontrada.');
    return loc;
  }

  async createLocation(data: { branch_id: string; name: string; code: string; type?: string }) {
    const loc = this.locationRepo.create({
      branchId: data.branch_id,
      name: data.name,
      code: data.code,
      type: data.type || 'storage',
    });
    return this.locationRepo.save(loc);
  }

  async updateLocation(id: string, data: Partial<StockLocation>) {
    const loc = await this.findLocation(id);
    Object.assign(loc, data);
    return this.locationRepo.save(loc);
  }

  async removeLocation(id: string) {
    await this.findLocation(id);
    await this.locationRepo.softDelete(id);
    return { success: true };
  }

  // ----------------- STOCK ITEMS / BALANCE -----------------
  async findStockOrCreate(branchId: string): Promise<Stock> {
    let stock = await this.stockRepo.findOne({ where: { branchId } });
    if (!stock) {
      stock = this.stockRepo.create({ branchId, active: true });
      stock = await this.stockRepo.save(stock);
    }
    return stock;
  }

  async getStockBalance(query: { branch_id?: string; search?: string; page?: number; per_page?: number }) {
    const page = Number(query.page) || 1;
    const perPage = Number(query.per_page) || 20;

    const qb = this.stockItemRepo
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.stock', 'stock')
      .leftJoinAndSelect('stock.branch', 'branch')
      .leftJoinAndSelect('item.product', 'product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand')
      .leftJoinAndSelect('item.units', 'unit', 'unit.active = :unitActive', { unitActive: true })
      .leftJoinAndSelect('unit.stockLocation', 'location')
      .leftJoinAndSelect('unit.condition', 'condition');

    if (query.branch_id) {
      qb.andWhere('stock.branchId = :branchId', { branchId: query.branch_id });
    }

    if (query.search) {
      qb.andWhere(
        '(product.name LIKE :search OR product.sku LIKE :search OR product.barcode LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    qb.orderBy('product.name', 'ASC')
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

  async getStockItems(query: { branch_id?: string; product_id?: string }) {
    const qb = this.stockItemRepo
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.stock', 'stock')
      .leftJoinAndSelect('item.product', 'product')
      .leftJoinAndSelect('item.attributeValues', 'attrValues')
      .leftJoinAndSelect('attrValues.productAttribute', 'attr');

    if (query.branch_id) {
      qb.andWhere('stock.branchId = :branchId', { branchId: query.branch_id });
    }

    if (query.product_id) {
      qb.andWhere('item.productId = :productId', { productId: query.product_id });
    }

    const data = await qb.getMany();
    return { data };
  }

  // ----------------- STOCK MOVEMENTS -----------------
  async getMovements(query: {
    branch_id?: string;
    product_id?: string;
    type?: string;
    page?: number;
    per_page?: number;
  }) {
    const page = Number(query.page) || 1;
    const perPage = Number(query.per_page) || 20;

    const qb = this.movementRepo
      .createQueryBuilder('mov')
      .leftJoinAndSelect('mov.branch', 'branch')
      .leftJoinAndSelect('mov.stockLocation', 'location')
      .leftJoinAndSelect('mov.product', 'product')
      .leftJoinAndSelect('mov.condition', 'condition');

    if (query.branch_id) {
      qb.andWhere('mov.branchId = :branchId', { branchId: query.branch_id });
    }

    if (query.product_id) {
      qb.andWhere('mov.productId = :productId', { productId: query.product_id });
    }

    if (query.type) {
      qb.andWhere('mov.type = :type', { type: query.type });
    }

    qb.orderBy('mov.createdAt', 'DESC')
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

  async recordMovement(data: {
    branch_id: string;
    stock_location_id: string;
    product_id: string;
    type: 'in' | 'out' | 'adjustment' | 'transfer_in' | 'transfer_out';
    quantity: number;
    unit_cost?: number;
    condition_id?: string;
    source?: string;
    reference?: string;
    notes?: string;
    units?: Array<{
      condition_id?: string;
      unit_cost?: number;
      stock_location_id?: string;
      source?: string;
      attributes?: Record<string, any>;
    }>;
  }) {
    return this.dataSource.transaction(async (manager) => {
      const branch = await manager.findOne(Branch, { where: { id: data.branch_id } });
      if (!branch) throw new NotFoundException('Filial não encontrada.');

      const location = await manager.findOne(StockLocation, { where: { id: data.stock_location_id } });
      if (!location) throw new NotFoundException('Localização de estoque não encontrada.');

      const product = await manager.findOne(Product, { where: { id: data.product_id } });
      if (!product) throw new NotFoundException('Produto não encontrado.');

      let stock = await manager.findOne(Stock, { where: { branchId: branch.id } });
      if (!stock) {
        stock = manager.create(Stock, { branchId: branch.id, active: true });
        stock = await manager.save(Stock, stock);
      }

      let stockItem = await manager.findOne(StockItem, {
        where: { stockId: stock.id, productId: product.id },
      });
      if (!stockItem) {
        stockItem = manager.create(StockItem, {
          stockId: stock.id,
          productId: product.id,
          quantity: 0,
          active: true,
        });
        stockItem = await manager.save(StockItem, stockItem);
      }

      const qty = Number(data.quantity);
      if (data.type === 'in' || data.type === 'transfer_in') {
        stockItem.quantity += qty;
      } else if (data.type === 'out' || data.type === 'transfer_out') {
        if (stockItem.quantity < qty) {
          throw new BadRequestException(`Estoque insuficiente. Saldo atual: ${stockItem.quantity}.`);
        }
        stockItem.quantity -= qty;
      } else if (data.type === 'adjustment') {
        stockItem.quantity = qty;
      }
      await manager.save(StockItem, stockItem);

      // Handle units if provided (e.g., serialized devices with IMEI)
      if (data.units && data.units.length > 0) {
        for (const u of data.units) {
          if (data.type === 'in' || data.type === 'transfer_in') {
            const unit = manager.create(StockUnit, {
              stockItemId: stockItem.id,
              stockLocationId: u.stock_location_id || location.id,
              conditionId: u.condition_id || data.condition_id || null,
              unitCost: Number(u.unit_cost !== undefined ? u.unit_cost : data.unit_cost || 0),
              source: u.source || data.source || null,
              attributes: u.attributes || {},
              active: true,
            });
            await manager.save(StockUnit, unit);
          }
        }
      }

      // Record movement log
      const movement = manager.create(StockMovement, {
        branchId: branch.id,
        stockLocationId: location.id,
        productId: product.id,
        type: data.type,
        quantity: qty,
        unitCost: data.unit_cost !== undefined ? Number(data.unit_cost) : null,
        conditionId: data.condition_id || null,
        source: data.source || null,
        reference: data.reference || null,
        notes: data.notes || null,
      });

      return manager.save(StockMovement, movement);
    });
  }

  async getAvailableUnits(query: { branch_id: string; product_id: string; location_id?: string }) {
    const stock = await this.stockRepo.findOne({ where: { branchId: query.branch_id } });
    if (!stock) return { data: [] };

    const stockItem = await this.stockItemRepo.findOne({
      where: { stockId: stock.id, productId: query.product_id },
    });
    if (!stockItem) return { data: [] };

    const qb = this.stockUnitRepo
      .createQueryBuilder('unit')
      .leftJoinAndSelect('unit.condition', 'condition')
      .leftJoinAndSelect('unit.stockLocation', 'location')
      .where('unit.stockItemId = :stockItemId', { stockItemId: stockItem.id })
      .andWhere('unit.active = :active', { active: true });

    if (query.location_id) {
      qb.andWhere('unit.stockLocationId = :locId', { locId: query.location_id });
    }

    const data = await qb.getMany();
    return { data };
  }
}
