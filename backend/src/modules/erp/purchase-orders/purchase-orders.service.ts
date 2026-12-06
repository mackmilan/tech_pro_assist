import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PurchaseOrder } from './purchase-order.entity';
import { PurchaseOrderItem } from './purchase-order-item.entity';
import { StockService } from '../stock/stock.service';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PurchaseOrder)
    private readonly orderRepo: Repository<PurchaseOrder>,
    @InjectRepository(PurchaseOrderItem)
    private readonly itemRepo: Repository<PurchaseOrderItem>,
    private readonly stockService: StockService,
  ) {}

  async findAll(query: {
    search?: string;
    branch_id?: string;
    supplier_id?: string;
    status?: string;
    page?: number;
    per_page?: number;
  }) {
    const page = Number(query.page) || 1;
    const perPage = Number(query.per_page) || 20;

    const qb = this.orderRepo
      .createQueryBuilder('po')
      .leftJoinAndSelect('po.branch', 'branch')
      .leftJoinAndSelect('po.supplier', 'supplier')
      .leftJoinAndSelect('po.items', 'items')
      .leftJoinAndSelect('items.product', 'product');

    if (query.search) {
      qb.andWhere('(po.number LIKE :search OR supplier.name LIKE :search)', {
        search: `%${query.search}%`,
      });
    }

    if (query.branch_id) {
      qb.andWhere('po.branchId = :branchId', { branchId: query.branch_id });
    }

    if (query.supplier_id) {
      qb.andWhere('po.supplierId = :supplierId', { supplierId: query.supplier_id });
    }

    if (query.status) {
      qb.andWhere('po.status = :status', { status: query.status });
    }

    qb.orderBy('po.createdAt', 'DESC')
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
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['branch', 'supplier', 'items', 'items.product'],
    });
    if (!order) throw new NotFoundException('Purchase order not found.');
    return order;
  }

  async create(data: {
    branch_id: string;
    supplier_id: string;
    order_date: string;
    expected_delivery_date?: string;
    payment_method?: string;
    payment_due_date?: string;
    shipping_cost?: number;
    discount?: number;
    notes?: string;
    number?: string;
    items: Array<{
      product_id: string;
      quantity: number;
      unit_cost: number;
      notes?: string;
    }>;
  }) {
    if (!data.items || data.items.length === 0) {
      throw new BadRequestException('A purchase order must contain at least one item.');
    }

    const number = data.number || this.generateOrderNumber();

    let subtotal = 0;
    const itemsToCreate = data.items.map((item) => {
      const qty = Number(item.quantity) || 1;
      const unitCost = Number(item.unit_cost) || 0;
      const total = qty * unitCost;
      subtotal += total;
      return {
        productId: item.product_id,
        quantity: qty,
        unitCost,
        total,
        notes: item.notes || null,
        active: true,
      };
    });

    const shipping = Number(data.shipping_cost) || 0;
    const discount = Number(data.discount) || 0;
    const total = Math.max(0, subtotal + shipping - discount);

    return this.dataSource.transaction(async (manager) => {
      const order = manager.create(PurchaseOrder, {
        branchId: data.branch_id,
        supplierId: data.supplier_id,
        number,
        status: 'draft',
        orderDate: data.order_date,
        expectedDeliveryDate: data.expected_delivery_date || null,
        paymentMethod: data.payment_method || null,
        paymentDueDate: data.payment_due_date || null,
        subtotal,
        shippingCost: shipping,
        discount,
        total,
        notes: data.notes || null,
        active: true,
      });

      const savedOrder = await manager.save(PurchaseOrder, order);

      for (const itm of itemsToCreate) {
        const orderItem = manager.create(PurchaseOrderItem, {
          purchaseOrderId: savedOrder.id,
          ...itm,
        });
        await manager.save(PurchaseOrderItem, orderItem);
      }

      return this.findOne(savedOrder.id);
    });
  }

  async update(id: string, data: any) {
    const order = await this.findOne(id);
    if (order.status === 'received') {
      throw new BadRequestException('A received purchase order cannot be modified.');
    }
    if (order.status === 'cancelled') {
      throw new BadRequestException('A cancelled purchase order cannot be modified.');
    }

    return this.dataSource.transaction(async (manager) => {
      if (data.items && data.items.length > 0) {
        // Remove existing items and recreate
        await manager.delete(PurchaseOrderItem, { purchaseOrderId: id });

        let subtotal = 0;
        for (const item of data.items) {
          const qty = Number(item.quantity) || 1;
          const unitCost = Number(item.unit_cost) || 0;
          const total = qty * unitCost;
          subtotal += total;

          const orderItem = manager.create(PurchaseOrderItem, {
            purchaseOrderId: id,
            productId: item.product_id,
            quantity: qty,
            unitCost,
            total,
            notes: item.notes || null,
            active: true,
          });
          await manager.save(PurchaseOrderItem, orderItem);
        }

        const shipping = Number(data.shipping_cost !== undefined ? data.shipping_cost : order.shippingCost) || 0;
        const discount = Number(data.discount !== undefined ? data.discount : order.discount) || 0;
        order.subtotal = subtotal;
        order.shippingCost = shipping;
        order.discount = discount;
        order.total = Math.max(0, subtotal + shipping - discount);
      }

      if (data.branch_id) order.branchId = data.branch_id;
      if (data.supplier_id) order.supplierId = data.supplier_id;
      if (data.order_date) order.orderDate = data.order_date;
      if (data.expected_delivery_date !== undefined) order.expectedDeliveryDate = data.expected_delivery_date;
      if (data.payment_method !== undefined) order.paymentMethod = data.payment_method;
      if (data.payment_due_date !== undefined) order.paymentDueDate = data.payment_due_date;
      if (data.notes !== undefined) order.notes = data.notes;
      if (data.status) order.status = data.status;

      await manager.save(PurchaseOrder, order);
      return this.findOne(id);
    });
  }

  async approve(id: string) {
    const order = await this.findOne(id);
    if (order.status !== 'draft') {
      throw new BadRequestException('Only draft purchase orders can be approved.');
    }
    order.status = 'approved';
    await this.orderRepo.save(order);
    return this.findOne(id);
  }

  async receive(
    id: string,
    data: {
      location_id: string;
      condition_id?: string;
      items?: Array<{
        product_id: string;
        quantity: number;
        unit_cost?: number;
        condition_id?: string;
        location_id?: string;
        units?: Array<{
          attributes?: Record<string, any>;
        }>;
      }>;
    },
  ) {
    const order = await this.findOne(id);
    if (order.status === 'received') {
      throw new BadRequestException('This purchase order has already been received.');
    }
    if (order.status === 'cancelled') {
      throw new BadRequestException('A cancelled purchase order cannot be received.');
    }

    const defaultLocationId = data.location_id;
    if (!defaultLocationId) {
      throw new BadRequestException('Specify a stock location for receiving.');
    }

    // Inbound each item
    for (const orderItem of order.items) {
      const inputItem = data.items?.find((i) => i.product_id === orderItem.productId);
      const locId = inputItem?.location_id || defaultLocationId;
      const conditionId = inputItem?.condition_id || data.condition_id || null;
      const unitCost = inputItem?.unit_cost !== undefined ? Number(inputItem.unit_cost) : Number(orderItem.unitCost);

      const units = inputItem?.units?.map((u) => ({
        condition_id: conditionId,
        unit_cost: unitCost,
        stock_location_id: locId,
        source: 'supplier',
        attributes: u.attributes || {},
      }));

      await this.stockService.recordMovement({
        branch_id: order.branchId,
        stock_location_id: locId,
        product_id: orderItem.productId,
        type: 'in',
        quantity: orderItem.quantity,
        unit_cost: unitCost,
        condition_id: conditionId || undefined,
        source: 'supplier',
        reference: order.number,
        notes: `Purchase receipt - Order ${order.number}`,
        units,
      });
    }

    order.status = 'received';
    order.receivedAt = new Date();
    await this.orderRepo.save(order);

    return this.findOne(id);
  }

  async cancel(id: string) {
    const order = await this.findOne(id);
    if (order.status === 'received') {
      throw new BadRequestException('A received purchase order cannot be cancelled directly.');
    }
    order.status = 'cancelled';
    await this.orderRepo.save(order);
    return this.findOne(id);
  }

  private generateOrderNumber(): string {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `PC-${dateStr}-${rand}`;
  }
}
