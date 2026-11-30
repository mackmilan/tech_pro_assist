import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToOne,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { Category } from '../categories/category.entity';

@Entity('product_fiscal_attributes')
export class ProductFiscalAttribute {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'target_type', type: 'varchar', length: 20, default: 'product' })
  targetType: 'product' | 'category';

  @Column({ name: 'product_id', type: 'uuid', nullable: true })
  productId?: string | null;

  @OneToOne(() => Product, (product) => product.fiscalAttributes, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product?: Product | null;

  @Column({ name: 'category_id', type: 'uuid', nullable: true })
  categoryId?: string | null;

  @ManyToOne(() => Category, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  category?: Category | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  ncm?: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  cest?: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  cfop?: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  origin?: string | null;

  @Column({ name: 'icms_cst', type: 'varchar', length: 10, nullable: true })
  icmsCst?: string | null;

  @Column({ name: 'icms_rate', type: 'decimal', precision: 5, scale: 2, nullable: true })
  icmsRate?: number | null;

  @Column({ name: 'pis_cst', type: 'varchar', length: 10, nullable: true })
  pisCst?: string | null;

  @Column({ name: 'pis_rate', type: 'decimal', precision: 5, scale: 2, nullable: true })
  pisRate?: number | null;

  @Column({ name: 'cofins_cst', type: 'varchar', length: 10, nullable: true })
  cofinsCst?: string | null;

  @Column({ name: 'cofins_rate', type: 'decimal', precision: 5, scale: 2, nullable: true })
  cofinsRate?: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
