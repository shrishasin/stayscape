import { format, parseISO, startOfMonth, subMonths, isValid } from "date-fns";
import type { Booking, User } from "@/types";

export interface MonthlyMetricPoint {
  monthKey: string;
  month: string;
  value: number;
  bookings: number;
  nights: number;
}

export function buildMonthlyBookingSeries(
  bookings: Booking[],
  monthsCount = 6,
  anchorDateStr = "2026-12-01"
): MonthlyMetricPoint[] {
  const anchor = startOfMonth(parseISO(anchorDateStr));
  const buckets: MonthlyMetricPoint[] = [];
  const bucketMap = new Map<string, MonthlyMetricPoint>();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = subMonths(anchor, i);
    const key = format(d, "yyyy-MM");
    const point: MonthlyMetricPoint = {
      monthKey: key,
      month: format(d, "MMM"),
      value: 0,
      bookings: 0,
      nights: 0,
    };
    buckets.push(point);
    bucketMap.set(key, point);
  }

  for (const b of bookings) {
    if (b.status === "cancelled") continue;
    const parsed = parseISO(b.checkIn);
    if (!isValid(parsed)) continue;
    const key = format(parsed, "yyyy-MM");
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.value += b.priceBreakdown.subtotal;
      bucket.bookings += 1;
      bucket.nights += b.nights;
    }
  }

  return buckets;
}

export function buildCumulativeUserGrowthSeries(
  users: User[],
  monthsCount = 6,
  anchorDateStr = "2026-12-01"
): { month: string; users: number }[] {
  const anchor = startOfMonth(parseISO(anchorDateStr));
  const series: { month: string; users: number }[] = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = subMonths(anchor, i);
    const endKey = format(d, "yyyy-MM");
    const count = users.filter((u) => {
      const joined = (u.joinedAt || "").slice(0, 7);
      return !joined || joined <= endKey;
    }).length;
    series.push({
      month: format(d, "MMM"),
      users: count,
    });
  }

  return series;
}
