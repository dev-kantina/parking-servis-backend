import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import workOrderService, { CreateWorkOrderDto, UpdateWorkOrderDto, WorkOrderFilters } from '../services/workOrderService';
import { ApiResponse } from '../types';
import { WorkOrderStatus, WorkOrderPriority } from '../../generated/prisma';
import { getBusinessDayBounds } from '../utils/timezone';
import { parseWorkOrderType } from '../utils/workOrderType';

export class WorkOrderController {
  async getAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        page = '1',
        limit = '10',
        status,
        priority,
        assignedToId,
        search,
        scheduledDateBefore,
        scheduledDateAfter,
        scheduledDate,
        deadlineBefore,
        deadlineAfter,
        workOrderType,
        shiftId,
      } = req.query;

      const filters: WorkOrderFilters = {};

      if (status && Object.values(WorkOrderStatus).includes(status as WorkOrderStatus)) {
        filters.status = status as WorkOrderStatus;
      }

      if (priority && Object.values(WorkOrderPriority).includes(priority as WorkOrderPriority)) {
        filters.priority = priority as WorkOrderPriority;
      }

      if (assignedToId) {
        filters.assignedToId = assignedToId as string;
      }

      if (search) {
        filters.search = search as string;
      }

      if (scheduledDateBefore) {
        const { end } = getBusinessDayBounds(scheduledDateBefore as string);
        filters.scheduledDateBefore = end;
      }

      if (scheduledDateAfter) {
        const { start } = getBusinessDayBounds(scheduledDateAfter as string);
        filters.scheduledDateAfter = start;
      }

      if (deadlineBefore) {
        const { end } = getBusinessDayBounds(deadlineBefore as string);
        filters.deadlineBefore = end;
      }

      if (deadlineAfter) {
        const { start } = getBusinessDayBounds(deadlineAfter as string);
        filters.deadlineAfter = start;
      }

      filters.workOrderType = parseWorkOrderType(workOrderType);

      if (scheduledDate) {
        filters.scheduledDate = scheduledDate as string;
      }

      if (shiftId) {
        filters.shiftId = shiftId as string;
      }

      const result = await workOrderService.getAll(
        filters,
        {
          page: parseInt(page as string, 10),
          limit: parseInt(limit as string, 10),
        },
        req.user ? { id: req.user.id, role: req.user.role } : undefined,
      );

      const response: ApiResponse = {
        success: true,
        data: result,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getMyOrders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('Korisnik nije autentifikovan');
      }

      const {
        page = '1',
        limit = '10',
        status,
        priority,
        scheduledDate,
        scheduledDateBefore,
        scheduledDateAfter,
        search,
        workOrderType,
      } = req.query;

      const filters: WorkOrderFilters = {};

      if (status && Object.values(WorkOrderStatus).includes(status as WorkOrderStatus)) {
        filters.status = status as WorkOrderStatus;
      }

      if (priority && Object.values(WorkOrderPriority).includes(priority as WorkOrderPriority)) {
        filters.priority = priority as WorkOrderPriority;
      }

      if (scheduledDate) {
        filters.scheduledDate = scheduledDate as string;
      }

      if (scheduledDateBefore) {
        const { end } = getBusinessDayBounds(scheduledDateBefore as string);
        filters.scheduledDateBefore = end;
      }

      if (scheduledDateAfter) {
        const { start } = getBusinessDayBounds(scheduledDateAfter as string);
        filters.scheduledDateAfter = start;
      }

      if (search) {
        filters.search = search as string;
      }

      filters.workOrderType = parseWorkOrderType(workOrderType);

      const result = await workOrderService.getMyOrders(req.user.id, filters, {
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
      });

      const response: ApiResponse = {
        success: true,
        data: result,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getStats(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await workOrderService.getStats();

      const response: ApiResponse = {
        success: true,
        data: stats,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const viewer = req.user ? { id: req.user.id, role: req.user.role } : undefined;
      const workOrder = await workOrderService.getById(id, viewer);

      const response: ApiResponse = {
        success: true,
        data: workOrder,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('Korisnik nije autentifikovan');
      }

      const data: CreateWorkOrderDto = req.body;
      const workOrder = await workOrderService.create(data, req.user.id);

      const response: ApiResponse = {
        success: true,
        message: 'Radni nalog uspješno kreiran',
        data: workOrder,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async createExtraordinary(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('Korisnik nije autentifikovan');
      }

      const { categoryId, description, location, latitude, longitude, gpsLatitude, gpsLongitude, priority } = req.body;
      const workOrder = await workOrderService.createExtraordinary(
        { categoryId, description, location, latitude, longitude, gpsLatitude, gpsLongitude, priority },
        req.user.id,
      );

      const response: ApiResponse = {
        success: true,
        message: 'Vanredan nalog prijavljen',
        data: workOrder,
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('Korisnik nije autentifikovan');
      }

      const { id } = req.params;
      const data: UpdateWorkOrderDto = req.body;
      const workOrder = await workOrderService.update(id, data, req.user.id, req.user.role);

      const response: ApiResponse = {
        success: true,
        message: 'Radni nalog uspješno ažuriran',
        data: workOrder,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('Korisnik nije autentifikovan');
      }

      const { id } = req.params;
      const { status, note } = req.body;

      if (!status || !Object.values(WorkOrderStatus).includes(status)) {
        throw new Error('Nevažeći status');
      }

      const workOrder = await workOrderService.updateStatus(
        id,
        status as WorkOrderStatus,
        req.user.id,
        req.user.role,
        note
      );

      const response: ApiResponse = {
        success: true,
        message: 'Status radnog naloga uspješno promijenjen',
        data: workOrder,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const result = await workOrderService.delete(id);

      const response: ApiResponse = {
        success: true,
        message: result.message,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getCalendarData(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { year, month, workerId, workOrderType } = req.query;

      const now = new Date();
      const calendarYear = year ? parseInt(year as string, 10) : now.getFullYear();
      const calendarMonth = month ? parseInt(month as string, 10) : now.getMonth() + 1;

      const woType = parseWorkOrderType(workOrderType);

      const data = await workOrderService.getCalendarData(
        calendarYear,
        calendarMonth,
        workerId as string | undefined,
        woType
      );

      const response: ApiResponse = {
        success: true,
        data,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getAffectedByAbsence(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId, date } = req.query;

      if (!userId || !date) {
        throw new Error('userId i date su obavezni parametri');
      }

      const workOrders = await workOrderService.getActiveByUserAndDate(
        userId as string,
        date as string,
      );

      const response: ApiResponse = {
        success: true,
        data: workOrders,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async reassign(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new Error('Korisnik nije autentifikovan');
      }

      const { reassignments } = req.body;
      const results = await workOrderService.reassignWorkOrders(reassignments, req.user.id);

      const response: ApiResponse = {
        success: true,
        message: 'Radni nalozi uspješno preraspoređeni',
        data: results,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  async getDayDetails(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { date } = req.params;
      const { workerId, workOrderType } = req.query;

      if (!date) {
        throw new Error('Datum je obavezan');
      }

      const woType = parseWorkOrderType(workOrderType);

      const data = await workOrderService.getDayDetails(date, workerId as string | undefined, woType);

      const response: ApiResponse = {
        success: true,
        data,
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }
}

export default new WorkOrderController();
