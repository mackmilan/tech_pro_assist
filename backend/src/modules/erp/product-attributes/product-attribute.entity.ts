import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Category } from '../categories/category.entity';

@Entity('product_attributes')
export class ProductAttribute {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 30, default: 'texto' })
  type: string; // 'texto' | 'numero' | 'selecao_unica' | 'selecao_multipla' | 'booleano'

  @Column({ type: 'simple-json', nullable: true })
  options?: string[] | null;

  @Column({ type: 'boolean', default: false })
  required: boolean;

  @Column({ name: 'differentiate_stock', type: 'boolean', default: false })
  differentiateStock: boolean;

  @Column({ name: 'per_unit', type: 'boolean', default: false })
  perUnit: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @ManyToMany(() => Category, { cascade: false })
  @JoinTable({
    name: 'category_product_attribute',
    joinColumn: { name: 'product_attribute_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  categories?: Category[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
