import { WorkOrderStatus } from '../../generated/prisma';

export interface TimeInterval {
  start: Date;
  end: Date;
}

/**
 * Vrijeme rada na nalogu: intervali u kojima je nalog bio "U toku", iz istorije statusa.
 * Ako je nalog još "U toku", posljednji interval traje do `now`.
 */
export function getWorkIntervals(
  history: { newStatus: WorkOrderStatus; createdAt: Date }[],
  now: Date = new Date(),
): TimeInterval[] {
  const sorted = [...history].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const intervals: TimeInterval[] = [];
  let start: Date | null = null;

  for (const entry of sorted) {
    if (entry.newStatus === WorkOrderStatus.IN_PROGRESS) {
      if (!start) start = entry.createdAt;
    } else if (start) {
      intervals.push({ start, end: entry.createdAt });
      start = null;
    }
  }
  if (start) intervals.push({ start, end: now });

  return intervals;
}

export function intervalMinutes({ start, end }: TimeInterval): number {
  return Math.max(0, (end.getTime() - start.getTime()) / 60000);
}

export function getWorkedMinutes(history: { newStatus: WorkOrderStatus; createdAt: Date }[]): number {
  return Math.round(getWorkIntervals(history).reduce((sum, i) => sum + intervalMinutes(i), 0));
}

/** Spaja intervale koji se preklapaju, da se isto vrijeme ne broji dva puta. */
export function mergeIntervals(intervals: TimeInterval[]): TimeInterval[] {
  const sorted = [...intervals].sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: TimeInterval[] = [];
  for (const i of sorted) {
    const last = merged[merged.length - 1];
    if (last && i.start <= last.end) {
      if (i.end > last.end) last.end = i.end;
    } else {
      merged.push({ start: i.start, end: i.end });
    }
  }
  return merged;
}

/** Minute intervala koje padaju u neki od (spojenih) prozora. */
export function overlapMinutes(interval: TimeInterval, windows: TimeInterval[]): number {
  return windows.reduce((sum, w) => {
    const start = Math.max(interval.start.getTime(), w.start.getTime());
    const end = Math.min(interval.end.getTime(), w.end.getTime());
    return sum + Math.max(0, end - start) / 60000;
  }, 0);
}
