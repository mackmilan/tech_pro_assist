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
  ) {}

  async onApplicationBootstrap() {
    await this.seed();
  }

  async seed() {
    // 1. Seed User
    const userCount = await this.userRepo.count();
    if (userCount === 0) {
      const password = await bcrypt.hash('admin123', 10);
      await this.userRepo.save(
        this.userRepo.create({
          name: 'Administrador Infocell',
          email: 'admin@infocell.com',
          password,
          active: true,
        }),
      );
      console.log('✅ Usuário administrador criado: admin@infocell.com / admin123');
    }

    // 2. Seed Branch
    let defaultBranch = await this.branchRepo.findOne({ where: { code: 'MATRIZ' } });
    if (!defaultBranch) {
      defaultBranch = await this.branchRepo.save(
        this.branchRepo.create({
          name: 'Matriz - Centro',
          code: 'MATRIZ',
          document: '12.345.678/0001-90',
          active: true,
        }),
      );
      console.log('✅ Filial Matriz criada.');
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

    const locCount = await this.locationRepo.count({ where: { branchId: defaultBranch.id } });
    let defaultLocation: StockLocation;
    if (locCount === 0) {
      defaultLocation = await this.locationRepo.save(
        this.locationRepo.create({
          branchId: defaultBranch.id,
          name: 'Estoque Central',
          code: 'DEP-01',
          type: 'storage',
        }),
      );
      await this.locationRepo.save(
        this.locationRepo.create({
          branchId: defaultBranch.id,
          name: 'Vitrine Loja',
          code: 'VIT-01',
          type: 'showcase',
        }),
      );
      console.log('✅ Localizações de estoque criadas.');
    } else {
      defaultLocation = await this.locationRepo.findOne({ where: { branchId: defaultBranch.id } });
    }

    // 4. Seed Conditions
    const conditionCount = await this.conditionRepo.count();
    let novoCond: ProductCondition;
    if (conditionCount === 0) {
      novoCond = await this.conditionRepo.save(
        this.conditionRepo.create({ name: 'Novo (Lacrado)', active: true }),
      );
      await this.conditionRepo.save(
        this.conditionRepo.create({ name: 'Seminovo Excelente', active: true }),
      );
      await this.conditionRepo.save(
        this.conditionRepo.create({ name: 'Seminovo Bom', active: true }),
      );
      console.log('✅ Condições de produto criadas.');
    } else {
      novoCond = await this.conditionRepo.findOne({ where: { name: 'Novo (Lacrado)' } });
    }

    // 5. Seed Categories
    let catCelulares = await this.categoryRepo.findOne({ where: { name: 'Smartphones & Celulares' } });
    if (!catCelulares) {
      catCelulares = await this.categoryRepo.save(
        this.categoryRepo.create({ name: 'Smartphones & Celulares' }),
      );
      await this.categoryRepo.save(
        this.categoryRepo.create({ name: 'Acessórios & Proteção' }),
      );
      await this.categoryRepo.save(
        this.categoryRepo.create({ name: 'Peças de Reposição' }),
      );
      console.log('✅ Categorias padrão criadas.');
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
      console.log('✅ Marcas padrão criadas.');
    }

    // 7. Seed Suppliers
    const supplierCount = await this.supplierRepo.count();
    if (supplierCount === 0) {
      await this.supplierRepo.save(
        this.supplierRepo.create({
          name: 'Distribuidora Tech Mobile Brasil',
          document: '98.765.432/0001-10',
          email: 'contato@techmobile.com.br',
          phone: '(11) 98765-4321',
        }),
      );
      console.log('✅ Fornecedor padrão criado.');
    }

    // 8. Seed Sample Products
    const prodCount = await this.productRepo.count();
    if (prodCount === 0) {
      const p1 = await this.productRepo.save(
        this.productRepo.create({
          sku: 'IPH-15P-128',
          barcode: '7891234567890',
          name: 'iPhone 15 Pro 128GB Titânio Natural',
          categoryId: catCelulares?.id || null,
          brandId: brandApple?.id || null,
          description: 'Smartphone Apple iPhone 15 Pro, tela 6.1, chip A17 Pro.',
          salePrice: 6899.0,
          costPrice: 5200.0,
          active: true,
        }),
      );

      const p2 = await this.productRepo.save(
        this.productRepo.create({
          sku: 'CAB-USB-C20',
          barcode: '7899876543210',
          name: 'Cabo USB-C para Lightning 1 Metro',
          categoryId: catCelulares?.id || null,
          brandId: brandApple?.id || null,
          description: 'Cabo original para carregamento rápido.',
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

      console.log('✅ Produtos demonstrativos e saldo inicial de estoque criados.');
    }
  }
}
