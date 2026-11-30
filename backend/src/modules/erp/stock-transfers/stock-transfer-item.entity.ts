import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { StockTransfer } from './stock-transfer.entity';
import { Product } from '../products/product.entity';
import { StockLocation } from '../stock/stock-location.entity';

@Entity('stock_transfer_items')
export class StockTransferItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stock_transfer_id', type: 'uuid' })
  stockTransferId: string;

  @ManyToOne(() => StockTransfer, (transfer) => transfer.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_transfer_id' })
  stockTransfer?: StockTransfer;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_id' })
  product?: Product;

  @Column({ name: 'from_stock_location_id', type: 'uuid' })
  fromStockLocationId: string;

  @ManyToOne(() => StockLocation, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'from_stock_location_id' })
  fromStockLocation?: StockLocation;

  @Column({ name: 'to_stock_location_id', type: 'uuid', nullable: true })
  toStockLocationId?: string | null;

  @ManyToOne(() => StockLocation, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'to_stock_location_id' })
  toStockLocation?: StockLocation | null;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'unit_cost', type: 'decimal', precision: 12, scale: 2, default: 0 })
  unitCost: number;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ name: 'stock_unit_ids', type: 'simple-json', nullable: true })
  stockUnitIds?: string[] | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
