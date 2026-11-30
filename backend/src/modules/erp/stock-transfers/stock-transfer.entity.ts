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
import { Branch } from '../../branches/entities/branch.entity';
import { StockTransferItem } from './stock-transfer-item.entity';

@Entity('stock_transfers')
export class StockTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'from_branch_id', type: 'uuid' })
  fromBranchId: string;

  @ManyToOne(() => Branch, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'from_branch_id' })
  fromBranch?: Branch;

  @Column({ name: 'to_branch_id', type: 'uuid' })
  toBranchId: string;

  @ManyToOne(() => Branch, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'to_branch_id' })
  toBranch?: Branch;

  @Column({ type: 'varchar', length: 50, unique: true })
  number: string;

  @Column({ type: 'varchar', length: 30, default: 'pending' })
  status: 'pending' | 'in_transit' | 'completed' | 'cancelled';

  @Column({ name: 'transfer_date', type: 'date' })
  transferDate: string;

  @Column({ name: 'expected_arrival_date', type: 'date', nullable: true })
  expectedArrivalDate?: string | null;

  @Column({ name: 'sent_at', type: 'datetime', nullable: true })
  sentAt?: Date | null;

  @Column({ name: 'received_at', type: 'datetime', nullable: true })
  receivedAt?: Date | null;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @OneToMany(() => StockTransferItem, (item) => item.stockTransfer, { cascade: true })
  items?: StockTransferItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
