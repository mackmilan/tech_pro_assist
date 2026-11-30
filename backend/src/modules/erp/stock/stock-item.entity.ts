import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Stock } from './stock.entity';
import { Product } from '../products/product.entity';
import { StockItemAttributeValue } from './stock-item-attribute-value.entity';
import { StockUnit } from './stock-unit.entity';

@Entity('stock_items')
export class StockItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'stock_id', type: 'uuid' })
  stockId: string;

  @ManyToOne(() => Stock, (stock) => stock.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_id' })
  stock?: Stock;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'product_id' })
  product?: Product;

  @Column({ type: 'integer', default: 0 })
  quantity: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @OneToMany(() => StockItemAttributeValue, (val) => val.stockItem)
  attributeValues?: StockItemAttributeValue[];

  @OneToMany(() => StockUnit, (unit) => unit.stockItem)
  units?: StockUnit[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
