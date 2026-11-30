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
import { Branch } from '../../branches/entities/branch.entity';
import { StockLocation } from './stock-location.entity';
import { Product } from '../products/product.entity';
import { ProductCondition } from '../product-conditions/product-condition.entity';

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'branch_id', type: 'uuid' })
  branchId: string;

  @ManyToOne(() => Branch, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id' })
  branch?: Branch;

  @Column({ name: 'stock_location_id', type: 'uuid' })
  stockLocationId: string;

  @ManyToOne(() => StockLocation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_location_id' })
  stockLocation?: StockLocation;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product?: Product;

  @Column({ name: 'condition_id', type: 'uuid', nullable: true })
  conditionId?: string | null;

  @ManyToOne(() => ProductCondition, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'condition_id' })
  condition?: ProductCondition | null;

  @Column({ type: 'varchar', length: 50 })
  type: 'in' | 'out' | 'adjustment' | 'transfer_in' | 'transfer_out';

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'unit_cost', type: 'decimal', precision: 12, scale: 2, nullable: true })
  unitCost?: number | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  source?: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  reference?: string | null;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
