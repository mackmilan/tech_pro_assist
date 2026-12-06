import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Branch } from '../branches/entities/branch.entity';
import { StockLocation } from '../erp/stock/stock-location.entity';
import { Stock } from '../erp/stock/stock.entity';
import { ProductCondition } from '../erp/product-conditions/product-condition.entity';
import { Category } from '../erp/categories/category.entity';
import { Brand } from '../erp/brands/brand.entity';
import { Product } from '../erp/products/product.entity';
import { Supplier } from '../erp/suppliers/supplier.entity';
import { StockItem } from '../erp/stock/stock-item.entity';
import { ProductAttribute } from '../erp/product-attributes/product-attribute.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Branch,
      StockLocation,
      Stock,
      ProductCondition,
      Category,
      Brand,
      Product,
      Supplier,
      StockItem,
      ProductAttribute,
    ]),
  ],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
