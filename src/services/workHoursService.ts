import { Role, WorkOrderStatus } from '../../generated/prisma';
import prisma from '../config/database';
import {
  eachDayInRange,
  formatBusinessDate,
  getBusinessDayOfWeek,
  getBusinessMonthBounds,
  parseDate,
  toBusinessUTC,
} from '../utils/timezone';
import {
  getWorkIntervals,
  intervalMinutes,
  mergeIntervals,
  overlapMinutes,
  TimeInterval,
} from '../utils/workTime';

interface ShiftTimes {
  startTime: string;
  endTime: string;
  intervals: { startTime: string; endTime: string }[];
}

export interface WorkHoursRow {
  userId: string;
  name: string;
  regularMinutes: number;
  extraordinaryMinutes: number;
  offShiftMinutes: number;
  totalMinutes: number;
  orderCount: number;
  pendingValidationCount: number;
}

function addDays(day: string, n: number): string {
  const date = parseDate(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

// Prozori smjene za jedan dan. Smjena koja prelazi ponoć završava sljedećeg dana.
function shiftWindows(day: string, shift: ShiftTimes): TimeInterval[] {
  return [shift, ...shift.intervals].map(({ startTime, endTime }) => ({
    start: toBusinessUTC(day, startTime),
    end: toBusinessUTC(endTime <= startTime ? addDays(day, 1) : day, endTime),
  }));
}

/**
 * Radni sati po radniku za mjesec: vrijeme "U toku" na završenim redovnim
 * i validnim vanrednim nalozima, i koliko od toga pada van smjene radnika.
 * shortcut: svaki dodijeljeni radnik dobija puno vrijeme naloga, jer istorija statusa ne bilježi rad po radniku.
 */
export async function getWorkHours(year: number, month: number): Promise<WorkHoursRow[]> {
  const { start: monthStart, end: monthEnd } = getBusinessMonthBounds(year, month);
  const firstDay = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = formatBusinessDate(monthEnd);

  const orders = await prisma.workOrder.findMany({
    where: {
      OR: [
        { isExtraordinary: false, status: WorkOrderStatus.COMPLETED },
        {
          isExtraordinary: true,
          status: { in: [WorkOrderStatus.VALIDATED, WorkOrderStatus.PENDING_VALIDATION] },
        },
      ],
      createdAt: { lte: monthEnd },
      completedAt: { gte: monthStart },
    },
    select: {
      isExtraordinary: true,
      status: true,
      assignments: { select: { userId: true } },
      statusHistory: { select: { newStatus: true, createdAt: true } },
    },
  });

  const assigneeIds = [...new Set(orders.flatMap((o) => o.assignments.map((a) => a.userId)))];
  const users = await prisma.user.findMany({
    where: { OR: [{ id: { in: assigneeIds } }, { role: Role.WORKER, isActive: true }] },
    select: { id: true, firstName: true, lastName: true },
    orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
  });
  const userIds = users.map((u) => u.id);

  // Smjena dana: unos za datum, inače sedmični šablon (isto kao provjera pristupa u smjeni)
  const days = eachDayInRange(addDays(firstDay, -1), lastDay);
  const shiftInclude = { shift: { include: { intervals: true } } };
  const [entries, weekly] = await Promise.all([
    prisma.scheduleEntry.findMany({
      where: { userId: { in: userIds }, date: { gte: parseDate(days[0]), lte: parseDate(lastDay) } },
      include: shiftInclude,
    }),
    prisma.employeeSchedule.findMany({ where: { userId: { in: userIds } }, include: shiftInclude }),
  ]);
  const entryShift = new Map(entries.map((e) => [`${e.userId}|${e.date.toISOString().slice(0, 10)}`, e.shift]));
  const weeklyShift = new Map(weekly.map((w) => [`${w.userId}|${w.dayOfWeek}`, w.shift]));
  const dayOfWeek = new Map(days.map((d) => [d, getBusinessDayOfWeek(toBusinessUTC(d, '12:00'))]));

  const windowsByUser = new Map<string, TimeInterval[]>();
  const windowsFor = (userId: string) => {
    let windows = windowsByUser.get(userId);
    if (!windows) {
      windows = mergeIntervals(
        days.flatMap((day) => {
          const shift =
            entryShift.get(`${userId}|${day}`) ?? weeklyShift.get(`${userId}|${dayOfWeek.get(day)}`);
          return shift ? shiftWindows(day, shift) : [];
        }),
      );
      windowsByUser.set(userId, windows);
    }
    return windows;
  };

  const rows = new Map(
    users.map((u) => [
      u.id,
      {
        userId: u.id,
        name: `${u.firstName} ${u.lastName}`,
        regularMinutes: 0,
        extraordinaryMinutes: 0,
        offShiftMinutes: 0,
        totalMinutes: 0,
        orderCount: 0,
        pendingValidationCount: 0,
      },
    ]),
  );

  for (const order of orders) {
    const intervals = getWorkIntervals(order.statusHistory, monthEnd)
      .map((i) => ({
        start: i.start < monthStart ? monthStart : i.start,
        end: i.end > monthEnd ? monthEnd : i.end,
      }))
      .filter((i) => i.end > i.start);
    if (intervals.length === 0) continue;

    for (const { userId } of order.assignments) {
      const row = rows.get(userId);
      if (!row) continue;
      if (order.status === WorkOrderStatus.PENDING_VALIDATION) {
        row.pendingValidationCount++;
        continue;
      }
      row.orderCount++;
      for (const interval of intervals) {
        const minutes = intervalMinutes(interval);
        if (order.isExtraordinary) row.extraordinaryMinutes += minutes;
        else row.regularMinutes += minutes;
        row.offShiftMinutes += minutes - overlapMinutes(interval, windowsFor(userId));
      }
    }
  }

  return [...rows.values()].map((row) => ({
    ...row,
    totalMinutes: Math.round(row.regularMinutes + row.extraordinaryMinutes),
    regularMinutes: Math.round(row.regularMinutes),
    extraordinaryMinutes: Math.round(row.extraordinaryMinutes),
    offShiftMinutes: Math.round(row.offShiftMinutes),
  }));
}
