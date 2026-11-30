import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Branch } from './entities/branch.entity';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';

@Injectable()
export class BranchesService {
  constructor(
    @InjectRepository(Branch)
    private readonly branchRepository: Repository<Branch>,
  ) {}

  async findAll(query: { search?: string; active?: boolean; page?: number; per_page?: number }) {
    const page = Number(query.page) || 1;
    const perPage = Number(query.per_page) || 20;
    const qb = this.branchRepository.createQueryBuilder('branch');

    if (query.search) {
      qb.andWhere('(branch.name LIKE :search OR branch.code LIKE :search OR branch.document LIKE :search)', {
        search: `%${query.search}%`,
      });
    }

    if (query.active !== undefined) {
      qb.andWhere('branch.active = :active', { active: String(query.active) === 'true' });
    }

    qb.orderBy('branch.name', 'ASC')
      .skip((page - 1) * perPage)
      .take(perPage);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      perPage,
      lastPage: Math.ceil(total / perPage),
    };
  }

  async listAllActive() {
    return this.branchRepository.find({
      where: { active: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string) {
    const branch = await this.branchRepository.findOne({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Filial não encontrada.');
    }
    return branch;
  }

  async create(dto: CreateBranchDto) {
    const existing = await this.branchRepository.findOne({ where: { code: dto.code } });
    if (existing) {
      throw new ConflictException('Já existe uma filial com este código.');
    }

    const branch = this.branchRepository.create({
      name: dto.name,
      code: dto.code,
      document: dto.document,
      active: dto.active !== undefined ? dto.active : true,
    });

    return this.branchRepository.save(branch);
  }

  async update(id: string, dto: UpdateBranchDto) {
    const branch = await this.branchRepository.findOne({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Filial não encontrada.');
    }

    if (dto.code && dto.code !== branch.code) {
      const existing = await this.branchRepository.findOne({ where: { code: dto.code } });
      if (existing && existing.id !== id) {
        throw new ConflictException('Já existe uma filial com este código.');
      }
      branch.code = dto.code;
    }

    if (dto.name) branch.name = dto.name;
    if (dto.document !== undefined) branch.document = dto.document;
    if (dto.active !== undefined) branch.active = dto.active;

    return this.branchRepository.save(branch);
  }

  async remove(id: string) {
    const branch = await this.branchRepository.findOne({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Filial não encontrada.');
    }
    await this.branchRepository.softDelete(id);
    return { success: true };
  }
}
