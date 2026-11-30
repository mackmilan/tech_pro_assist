import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// Entities
import { Category } from './categories/category.entity';
import { Brand } from './brands/brand.entity';
import { Supplier } from './suppliers/supplier.entity';
import { ProductCondition } from './product-conditions/product-condition.entity';
import { ProductAttribute } from './product-attributes/product-attribute.entity';
import { Product } from './products/product.entity';
import { ProductFiscalAttribute } from './products/product-fiscal-attribute.entity';
import { StockLocation } from './stock/stock-location.entity';
import { Stock } from './stock/stock.entity';
import { StockItem } from './stock/stock-item.entity';
import { StockItemAttributeValue } from './stock/stock-item-attribute-value.entity';
import { StockUnit } from './stock/stock-unit.entity';
import { StockMovement } from './stock/stock-movement.entity';
import { PurchaseOrder } from './purchase-orders/purchase-order.entity';
import { PurchaseOrderItem } from './purchase-orders/purchase-order-item.entity';
import { StockTransfer } from './stock-transfers/stock-transfer.entity';
import { StockTransferItem } from './stock-transfers/stock-transfer-item.entity';
import { Branch } from '../branches/entities/branch.entity';

// Services
import { CategoriesService } from './categories/categories.service';
import { BrandsService } from './brands/brands.service';
import { SuppliersService } from './suppliers/suppliers.service';
import { ProductConditionsService } from './product-conditions/product-conditions.service';
import { ProductAttributesService } from './product-attributes/product-attributes.service';
import { ProductsService } from './products/products.service';
import { ProductFiscalAttributesService } from './products/product-fiscal-attributes.service';
import { StockService } from './stock/stock.service';
import { PurchaseOrdersService } from './purchase-orders/purchase-orders.service';
import { StockTransfersService } from './stock-transfers/stock-transfers.service';

// Controllers
import { CategoriesController } from './categories/categories.controller';
import { BrandsController } from './brands/brands.controller';
import { SuppliersController } from './suppliers/suppliers.controller';
import { ProductConditionsController } from './product-conditions/product-conditions.controller';
import { ProductAttributesController } from './product-attributes/product-attributes.controller';
import { ProductsController } from './products/products.controller';
import { ProductFiscalAttributesController } from './products/product-fiscal-attributes.controller';
import { StockController } from './stock/stock.controller';
import { PurchaseOrdersController } from './purchase-orders/purchase-orders.controller';
import { StockTransfersController } from './stock-transfers/stock-transfers.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Category,
      Brand,
      Supplier,
      ProductCondition,
      ProductAttribute,
      Product,
      ProductFiscalAttribute,
      StockLocation,
      Stock,
      StockItem,
      StockItemAttributeValue,
      StockUnit,
      StockMovement,
      PurchaseOrder,
      PurchaseOrderItem,
      StockTransfer,
      StockTransferItem,
      Branch,
    ]),
  ],
  providers: [
    CategoriesService,
    BrandsService,
    SuppliersService,
    ProductConditionsService,
    ProductAttributesService,
    ProductsService,
    ProductFiscalAttributesService,
    StockService,
    PurchaseOrdersService,
    StockTransfersService,
  ],
  controllers: [
    CategoriesController,
    BrandsController,
    SuppliersController,
    ProductConditionsController,
    ProductAttributesController,
    ProductsController,
    ProductFiscalAttributesController,
    StockController,
    PurchaseOrdersController,
    StockTransfersController,
  ],
  exports: [
    CategoriesService,
    BrandsService,
    SuppliersService,
    ProductConditionsService,
    ProductAttributesService,
    ProductsService,
    ProductFiscalAttributesService,
    StockService,
    PurchaseOrdersService,
    StockTransfersService,
    TypeOrmModule,
  ],
})
export class ErpModule {}
