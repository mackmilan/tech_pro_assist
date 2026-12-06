import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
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

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Branch)
    private readonly branchRepo: Repository<Branch>,
    @InjectRepository(StockLocation)
    private readonly locationRepo: Repository<StockLocation>,
    @InjectRepository(Stock)
    private readonly stockRepo: Repository<Stock>,
    @InjectRepository(ProductCondition)
    private readonly conditionRepo: Repository<ProductCondition>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Brand)
    private readonly brandRepo: Repository<Brand>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Supplier)
    private readonly supplierRepo: Repository<Supplier>,
    @InjectRepository(StockItem)
    private readonly stockItemRepo: Repository<StockItem>,
    @InjectRepository(ProductAttribute)
    private readonly productAttributeRepo: Repository<ProductAttribute>,
  ) {}

  async onApplicationBootstrap() {
    await this.seed();
  }

  async seed() {
    await this.migrateLegacyData();

    // 1. Seed User
    const userCount = await this.userRepo.count();
    if (userCount === 0) {
      const password = await bcrypt.hash('Demo123!', 10);
      await this.userRepo.save(
        this.userRepo.create({
          name: 'Alex Morgan',
          email: 'alex.morgan@techassistpro.com',
          password,
          active: true,
        }),
      );
      console.log('✅ Demo user created: alex.morgan@techassistpro.com / Demo123!');
    }

    // 2. Seed Branch
    let defaultBranch = await this.branchRepo.findOne({ where: { code: 'HQ' } });
    if (!defaultBranch) {
      defaultBranch = await this.branchRepo.save(
        this.branchRepo.create({
          name: 'Head Office - Downtown',
          code: 'HQ',
          document: '12.345.678/0001-90',
          active: true,
        }),
      );
      console.log('✅ Head office branch created.');
    }

    // 3. Seed Stock & Locations
    let stock = await this.stockRepo.findOne({ where: { branchId: defaultBranch.id } });
    if (!stock) {
      stock = await this.stockRepo.save(
        this.stockRepo.create({
          branchId: defaultBranch.id,
          active: true,
        }),
      );
    }

    const locationCount = await this.locationRepo.count({ where: { branchId: defaultBranch.id } });
    let defaultLocation: StockLocation;
    if (locationCount === 0) {
      defaultLocation = await this.locationRepo.save(
        this.locationRepo.create({
          branchId: defaultBranch.id,
          name: 'Central Warehouse',
          code: 'DEP-01',
          type: 'storage',
        }),
      );
      await this.locationRepo.save(
        this.locationRepo.create({
          branchId: defaultBranch.id,
          name: 'Store Showcase',
          code: 'VIT-01',
          type: 'showcase',
        }),
      );
      console.log('✅ Stock locations created.');
    } else {
      defaultLocation = await this.locationRepo.findOne({ where: { branchId: defaultBranch.id } });
    }

    // 4. Seed Conditions
    const conditionCount = await this.conditionRepo.count();
    let newCondition: ProductCondition;
    if (conditionCount === 0) {
      newCondition = await this.conditionRepo.save(
        this.conditionRepo.create({ name: 'New (Sealed)', active: true }),
      );
      await this.conditionRepo.save(
        this.conditionRepo.create({ name: 'Pre-owned - Excellent', active: true }),
      );
      await this.conditionRepo.save(
        this.conditionRepo.create({ name: 'Pre-owned - Good', active: true }),
      );
      console.log('✅ Product conditions created.');
    } else {
      newCondition = await this.conditionRepo.findOne({ where: { name: 'New (Sealed)' } });
    }

    // 5. Seed Categories
    let smartphonesCategory = await this.categoryRepo.findOne({ where: { name: 'Smartphones & Mobile Phones' } });
    if (!smartphonesCategory) {
      smartphonesCategory = await this.categoryRepo.save(
        this.categoryRepo.create({ name: 'Smartphones & Mobile Phones' }),
      );
      await this.categoryRepo.save(
        this.categoryRepo.create({ name: 'Accessories & Protection' }),
      );
      await this.categoryRepo.save(
        this.categoryRepo.create({ name: 'Replacement Parts' }),
      );
      console.log('✅ Default categories created.');
    }

    // 6. Seed Brands
    let brandApple = await this.brandRepo.findOne({ where: { name: 'Apple' } });
    if (!brandApple) {
      brandApple = await this.brandRepo.save(
        this.brandRepo.create({ name: 'Apple', active: true }),
      );
      await this.brandRepo.save(
        this.brandRepo.create({ name: 'Samsung', active: true }),
      );
      await this.brandRepo.save(
        this.brandRepo.create({ name: 'Xiaomi', active: true }),
      );
      await this.brandRepo.save(
        this.brandRepo.create({ name: 'Motorola', active: true }),
      );
      console.log('✅ Default brands created.');
    }

    // 7. Seed Suppliers
    const supplierCount = await this.supplierRepo.count();
    if (supplierCount === 0) {
      await this.supplierRepo.save(
        this.supplierRepo.create({
          name: 'Tech Mobile Distribution Company',
          document: '98.765.432/0001-10',
          email: 'contato@techmobile.com.br',
          phone: '(11) 98765-4321',
        }),
      );
      console.log('✅ Default supplier created.');
    }

    // 8. Seed Sample Products
    const productCount = await this.productRepo.count();
    if (productCount === 0) {
      const p1 = await this.productRepo.save(
        this.productRepo.create({
          sku: 'IPH-15P-128',
          barcode: '7891234567890',
          name: 'iPhone 15 Pro 128GB Natural Titanium',
          categoryId: smartphonesCategory?.id || null,
          brandId: brandApple?.id || null,
          description: 'Apple iPhone 15 Pro smartphone, 6.1-inch display, A17 Pro chip.',
          salePrice: 6899.0,
          costPrice: 5200.0,
          active: true,
        }),
      );

      const p2 = await this.productRepo.save(
        this.productRepo.create({
          sku: 'CAB-USB-C20',
          barcode: '7899876543210',
          name: '1-Meter USB-C to Lightning Cable',
          categoryId: smartphonesCategory?.id || null,
          brandId: brandApple?.id || null,
          description: 'Original cable for fast charging.',
          salePrice: 149.9,
          costPrice: 65.0,
          active: true,
        }),
      );

      // Create stock items for these products
      if (stock) {
        await this.stockItemRepo.save(
          this.stockItemRepo.create({
            stockId: stock.id,
            productId: p1.id,
            quantity: 5,
            active: true,
          }),
        );
        await this.stockItemRepo.save(
          this.stockItemRepo.create({
            stockId: stock.id,
            productId: p2.id,
            quantity: 25,
            active: true,
          }),
        );
      }

      console.log('✅ Sample products and opening stock balances created.');
    }
  }

  private async migrateLegacyData() {
    const legacyAttributeTypes: Record<string, string> = {
      texto: 'text',
      numero: 'number',
      selecao_unica: 'single_select',
      selecao_multipla: 'multiple_select',
      booleano: 'boolean',
    };
    const attributes = await this.productAttributeRepo.find();
    for (const attribute of attributes) {
      if (legacyAttributeTypes[attribute.type]) {
        attribute.type = legacyAttributeTypes[attribute.type];
        await this.productAttributeRepo.save(attribute);
      }
    }

    const legacyBranch = await this.branchRepo.findOne({ where: { code: 'MATRIZ' } });
    if (legacyBranch) {
      const existingHeadOffice = await this.branchRepo.findOne({ where: { code: 'HQ' } });
      if (legacyBranch.name === 'Matriz - Centro') {
        legacyBranch.name = 'Head Office - Downtown';
      }
      if (!existingHeadOffice || existingHeadOffice.id === legacyBranch.id) {
        legacyBranch.code = 'HQ';
      }
      await this.branchRepo.save(legacyBranch);
    }

    const legacyLocations = await this.locationRepo.find();
    const locationNames: Record<string, string> = {
      'Estoque Central': 'Central Warehouse',
      'Vitrine Loja': 'Store Showcase',
    };
    for (const location of legacyLocations) {
      if (locationNames[location.name]) {
        location.name = locationNames[location.name];
        await this.locationRepo.save(location);
      }
    }

    const legacyConditions = await this.conditionRepo.find();
    const conditionNames: Record<string, string> = {
      'Novo (Lacrado)': 'New (Sealed)',
      'Seminovo Excelente': 'Pre-owned - Excellent',
      'Seminovo Bom': 'Pre-owned - Good',
    };
    for (const condition of legacyConditions) {
      if (conditionNames[condition.name]) {
        condition.name = conditionNames[condition.name];
        await this.conditionRepo.save(condition);
      }
    }

    const legacyCategories = await this.categoryRepo.find();
    const categoryNames: Record<string, string> = {
      'Smartphones & Celulares': 'Smartphones & Mobile Phones',
      'Acessórios & Proteção': 'Accessories & Protection',
      'Peças de Reposição': 'Replacement Parts',
    };
    for (const category of legacyCategories) {
      if (categoryNames[category.name]) {
        category.name = categoryNames[category.name];
        await this.categoryRepo.save(category);
      }
    }

    const legacySupplier = await this.supplierRepo.findOne({
      where: { name: 'Distribuidora Tech Mobile Brasil' },
    });
    if (legacySupplier) {
      legacySupplier.name = 'Tech Mobile Distribution Company';
      await this.supplierRepo.save(legacySupplier);
    }

    const legacyProducts = [
      {
        sku: 'IPH-15P-128',
        oldName: 'iPhone 15 Pro 128GB Titânio Natural',
        name: 'iPhone 15 Pro 128GB Natural Titanium',
        oldDescription: 'Smartphone Apple iPhone 15 Pro, tela 6.1, chip A17 Pro.',
        description: 'Apple iPhone 15 Pro smartphone, 6.1-inch display, A17 Pro chip.',
      },
      {
        sku: 'CAB-USB-C20',
        oldName: 'Cabo USB-C para Lightning 1 Metro',
        name: '1-Meter USB-C to Lightning Cable',
        oldDescription: 'Cabo original para carregamento rápido.',
        description: 'Original cable for fast charging.',
      },
    ];
    for (const legacyProduct of legacyProducts) {
      const product = await this.productRepo.findOne({
        where: { sku: legacyProduct.sku },
      });
      if (product?.name === legacyProduct.oldName) {
        product.name = legacyProduct.name;
        if (product.description === legacyProduct.oldDescription) {
          product.description = legacyProduct.description;
        }
        await this.productRepo.save(product);
      }
    }
  }
}
