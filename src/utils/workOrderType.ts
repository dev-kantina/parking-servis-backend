export const WORK_ORDER_TYPES = ['standard', 'regular', 'extraordinary'] as const;

export type WorkOrderType = 'all' | (typeof WORK_ORDER_TYPES)[number];

export function parseWorkOrderType(value: unknown): WorkOrderType | undefined {
  return WORK_ORDER_TYPES.find((t) => t === value);
}

/** Prisma `where` dio za filter "vrsta naloga". */
export function workOrderTypeWhere(type?: WorkOrderType) {
  if (type === 'standard') return { standardId: { not: null } };
  if (type === 'regular') return { standardId: null, isExtraordinary: false };
  if (type === 'extraordinary') return { isExtraordinary: true };
  return {};
}
