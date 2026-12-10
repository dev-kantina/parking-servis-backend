import prisma from '../config/database';
import { ApiError } from '../utils/ApiError';

export class ExtraordinaryCategoryService {
  async getAll(includeInactive = false) {
    return prisma.extraordinaryCategory.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async create(name: string) {
    await this.assertNameFree(name);
    return prisma.extraordinaryCategory.create({ data: { name } });
  }

  async update(id: string, data: { name?: string; isActive?: boolean }) {
    const category = await prisma.extraordinaryCategory.findUnique({ where: { id } });
    if (!category) {
      throw ApiError.notFound('Kategorija nije pronađena');
    }
    if (data.name !== undefined && data.name !== category.name) {
      await this.assertNameFree(data.name);
    }
    return prisma.extraordinaryCategory.update({
      where: { id },
      data: { name: data.name, isActive: data.isActive },
    });
  }

  private async assertNameFree(name: string) {
    const existing = await prisma.extraordinaryCategory.findUnique({ where: { name } });
    if (existing) {
      throw ApiError.badRequest('Kategorija sa ovim nazivom već postoji');
    }
  }
}

export default new ExtraordinaryCategoryService();
