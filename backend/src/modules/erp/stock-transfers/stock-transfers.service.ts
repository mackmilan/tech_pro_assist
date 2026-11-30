import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { StockTransfer } from './stock-transfer.entity';
import { StockTransferItem } from './stock-transfer-item.entity';
import { StockLocation } from '../stock/stock-location.entity';
import { StockItem } from '../stock/stock-item.entity';
import { StockUnit } from '../stock/stock-unit.entity';
import { StockMovement } from '../stock/stock-movement.entity';
import { Stock } from '../stock/stock.entity';
import { StockService } from '../stock/stock.service';

@Injectable()
export class StockTransfersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(StockTransfer)
    private readonly transferRepo: Repository<StockTransfer>,
    @InjectRepository(StockTransferItem)
    private readonly itemRepo: Repository<StockTransferItem>,
    private readonly stockService: StockService,
  ) {}

  async findAll(query: {
    search?: string;
    from_branch_id?: string;
    to_branch_id?: string;
    status?: string;
    page?: number;
    per_page?: number;
  }) {
    const page = Number(query.page) || 1;
    const perPage = Number(query.per_page) || 20;

    const qb = this.transferRepo
      .createQueryBuilder('st')
      .leftJoinAndSelect('st.fromBranch', 'fromBranch')
      .leftJoinAndSelect('st.toBranch', 'toBranch')
      .leftJoinAndSelect('st.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('items.fromStockLocation', 'fromLoc')
      .leftJoinAndSelect('items.toStockLocation', 'toLoc');

    if (query.search) {
      qb.andWhere(
        '(st.number LIKE :search OR st.notes LIKE :search OR product.name LIKE :search OR product.sku LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.from_branch_id) {
      qb.andWhere('st.fromBranchId = :fromBranchId', { fromBranchId: query.from_branch_id });
    }

    if (query.to_branch_id) {
      qb.andWhere('st.toBranchId = :toBranchId', { toBranchId: query.to_branch_id });
    }

    if (query.status) {
      qb.andWhere('st.status = :status', { status: query.status });
    }

    qb.orderBy('st.createdAt', 'DESC')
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
    const transfer = await this.transferRepo.findOne({
      where: { id },
      relations: [
        'fromBranch',
        'toBranch',
        'items',
        'items.product',
        'items.fromStockLocation',
        'items.toStockLocation',
      ],
    });
    if (!transfer) throw new NotFoundException('Transferência não encontrada.');
    return transfer;
  }

  async create(data: {
    from_branch_id: string;
    to_branch_id: string;
    transfer_date: string;
    expected_arrival_date?: string;
    notes?: string;
    status?: 'pending' | 'in_transit';
    items: Array<{
      product_id: string;
      from_stock_location_id: string;
      to_stock_location_id?: string;
      quantity: number;
      unit_cost?: number;
      notes?: string;
      stock_unit_ids?: string[];
    }>;
  }) {
    if (data.from_branch_id === data.to_branch_id) {
      throw new BadRequestException('A filial de origem e destino devem ser diferentes.');
    }
    if (!data.items || data.items.length === 0) {
      throw new BadRequestException('A transferência deve possuir ao menos um item.');
    }

    const number = this.generateTransferNumber();
    const status = data.status || 'pending';

    const transfer = await this.dataSource.transaction(async (manager) => {
      const st = manager.create(StockTransfer, {
        fromBranchId: data.from_branch_id,
        toBranchId: data.to_branch_id,
        number,
        status,
        transferDate: data.transfer_date,
        expectedArrivalDate: data.expected_arrival_date || null,
        sentAt: status === 'in_transit' ? new Date() : null,
        notes: data.notes || null,
        active: true,
      });

      const saved = await manager.save(StockTransfer, st);

      for (const item of data.items) {
        const ti = manager.create(StockTransferItem, {
          stockTransferId: saved.id,
          productId: item.product_id,
          fromStockLocationId: item.from_stock_location_id,
          toStockLocationId: item.to_stock_location_id || null,
          quantity: Number(item.quantity) || 1,
          unitCost: Number(item.unit_cost) || 0,
          notes: item.notes || null,
          stockUnitIds: item.stock_unit_ids || null,
          active: true,
        });
        await manager.save(StockTransferItem, ti);
      }

      return saved;
    });

    if (status === 'in_transit') {
      await this.send(transfer.id);
    }

    return this.findOne(transfer.id);
  }

  async send(id: string) {
    const transfer = await this.findOne(id);
    if (transfer.status !== 'pending') {
      throw new BadRequestException('Apenas transferências pendentes podem ser despachadas.');
    }

    await this.dataSource.transaction(async (manager) => {
      for (const item of transfer.items) {
        // Record deduction from source
        await this.stockService.recordMovement({
          branch_id: transfer.fromBranchId,
          stock_location_id: item.fromStockLocationId,
          product_id: item.productId,
          type: 'transfer_out',
          quantity: item.quantity,
          reference: transfer.number,
          notes: `Transferência enviada para filial ${transfer.toBranch?.name}`,
        });

        // If specific units were linked, mark them inactive during transit
        if (item.stockUnitIds && item.stockUnitIds.length > 0) {
          await manager.update(StockUnit, { id: In(item.stockUnitIds) }, { active: false });
        }
      }

      transfer.status = 'in_transit';
      transfer.sentAt = new Date();
      await manager.save(StockTransfer, transfer);
    });

    return this.findOne(id);
  }

  async receive(
    id: string,
    data?: {
      items?: Array<{
        transfer_item_id: string;
        to_stock_location_id: string;
      }>;
    },
  ) {
    const transfer = await this.findOne(id);
    if (transfer.status !== 'in_transit') {
      throw new BadRequestException('Apenas transferências em trânsito podem ser recebidas.');
    }

    await this.dataSource.transaction(async (manager) => {
      const toStock = await this.stockService.findStockOrCreate(transfer.toBranchId);

      for (const item of transfer.items) {
        const itemOverride = data?.items?.find((i) => i.transfer_item_id === item.id);
        const toLocationId = itemOverride?.to_stock_location_id || item.toStockLocationId;

        if (!toLocationId) {
          throw new BadRequestException(
            `Informe a localização de destino para o produto ${item.product?.name}.`,
          );
        }

        // Add stock to destination branch
        await this.stockService.recordMovement({
          branch_id: transfer.toBranchId,
          stock_location_id: toLocationId,
          product_id: item.productId,
          type: 'transfer_in',
          quantity: item.quantity,
          reference: transfer.number,
          notes: `Transferência recebida da filial ${transfer.fromBranch?.name}`,
        });

        // Move serialized units to target stock item and location
        if (item.stockUnitIds && item.stockUnitIds.length > 0) {
          let destStockItem = await manager.findOne(StockItem, {
            where: { stockId: toStock.id, productId: item.productId },
          });
          if (!destStockItem) {
            destStockItem = manager.create(StockItem, {
              stockId: toStock.id,
              productId: item.productId,
              quantity: 0,
              active: true,
            });
            destStockItem = await manager.save(StockItem, destStockItem);
          }

          await manager.update(
            StockUnit,
            { id: In(item.stockUnitIds) },
            {
              stockItemId: destStockItem.id,
              stockLocationId: toLocationId,
              active: true,
            },
          );
        }
      }

      transfer.status = 'completed';
      transfer.receivedAt = new Date();
      await manager.save(StockTransfer, transfer);
    });

    return this.findOne(id);
  }

  async cancel(id: string) {
    const transfer = await this.findOne(id);
    if (transfer.status === 'completed') {
      throw new BadRequestException('Transferências concluídas não podem ser canceladas.');
    }
    if (transfer.status === 'cancelled') {
      throw new BadRequestException('Transferência já cancelada.');
    }

    await this.dataSource.transaction(async (manager) => {
      // If was in_transit, return stock to origin
      if (transfer.status === 'in_transit') {
        for (const item of transfer.items) {
          await this.stockService.recordMovement({
            branch_id: transfer.fromBranchId,
            stock_location_id: item.fromStockLocationId,
            product_id: item.productId,
            type: 'in',
            quantity: item.quantity,
            reference: transfer.number,
            notes: `Cancelamento de transferência para filial ${transfer.toBranch?.name}`,
          });

          if (item.stockUnitIds && item.stockUnitIds.length > 0) {
            await manager.update(StockUnit, { id: In(item.stockUnitIds) }, { active: true });
          }
        }
      }

      transfer.status = 'cancelled';
      await manager.save(StockTransfer, transfer);
    });

    return this.findOne(id);
  }

  private generateTransferNumber(): string {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `TRF-${dateStr}-${rand}`;
  }
}
