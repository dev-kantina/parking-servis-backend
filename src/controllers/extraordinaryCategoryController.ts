import { Response, NextFunction } from 'express';
import { AuthRequest, ApiResponse } from '../types';
import extraordinaryCategoryService from '../services/extraordinaryCategoryService';

export class ExtraordinaryCategoryController {
  async getAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await extraordinaryCategoryService.getAll(req.query.includeInactive === 'true');
      const response: ApiResponse = { success: true, data };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await extraordinaryCategoryService.create(req.body.name);
      const response: ApiResponse = { success: true, message: 'Kategorija dodata', data };
      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, isActive } = req.body;
      const data = await extraordinaryCategoryService.update(req.params.id, { name, isActive });
      const response: ApiResponse = { success: true, message: 'Kategorija sačuvana', data };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }
}

export default new ExtraordinaryCategoryController();
