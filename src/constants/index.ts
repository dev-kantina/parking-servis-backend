import { WorkOrderStatus, WorkOrderPriority } from '../../generated/prisma';

export const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  NEW: 'Novi',
  ACCEPTED: 'Prihvaćen',
  IN_PROGRESS: 'U toku',
  ON_HOLD: 'Pauziran',
  COMPLETED: 'Završen',
  CANCELLED: 'Otkazan',
  DECLINED: 'Odbijen',
  PENDING_VALIDATION: 'Čeka potvrdu',
  VALIDATED: 'Validan',
  REJECTED: 'Nije validan',
};

// Statusi u kojima se na nalogu više ne radi
export const CLOSED_STATUSES: WorkOrderStatus[] = [
  'COMPLETED',
  'CANCELLED',
  'DECLINED',
  'PENDING_VALIDATION',
  'VALIDATED',
  'REJECTED',
];

export const PRIORITY_LABELS: Record<WorkOrderPriority, string> = {
  LOW: 'Nizak',
  MEDIUM: 'Srednji',
  HIGH: 'Visok',
  URGENT: 'Hitan',
};
