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
import { StockItem } from './stock-item.entity';
import { StockLocation } from './stock-location.entity';
import { ProductCondition } from '../product-conditions/product-condition.entity';

@Entity('stock_units')
export class StockUnit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stock_item_id', type: 'uuid' })
  stockItemId: string;

  @ManyToOne(() => StockItem, (item) => item.units, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_item_id' })
  stockItem?: StockItem;

  @Column({ name: 'stock_location_id', type: 'uuid', nullable: true })
  stockLocationId?: string | null;

  @ManyToOne(() => StockLocation, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'stock_location_id' })
  stockLocation?: StockLocation | null;

  @Column({ name: 'condition_id', type: 'uuid', nullable: true })
  conditionId?: string | null;

  @ManyToOne(() => ProductCondition, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'condition_id' })
  condition?: ProductCondition | null;

  @Column({ name: 'unit_cost', type: 'decimal', precision: 12, scale: 2, default: 0 })
  unitCost: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  source?: string | null; // 'supplier', 'device', 'miscellaneous'

  @Column({ type: 'simple-json', default: '{}' })
  attributes: Record<string, any>; // e.g. { imei: '...', imei2: '...', serial_number: '...' }

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
