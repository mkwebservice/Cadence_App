/**
 * Timezone-safe local calendar date helpers using YYYY-MM-DD keys.
 * All Date objects are created at 12:00 local time to prevent DST boundary shifts.
 */

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(dateStr: string, delta: number): string {
  const d = parseDateKey(dateStr);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

/**
 * ISO weekday: 1 = Monday ... 7 = Sunday
 */
export function getIsoWeekday(dateStr: string): number {
  const jsDay = parseDateKey(dateStr).getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return jsDay === 0 ? 7 : jsDay;
}

/**
 * Returns the Monday date key for the ISO week containing dateStr.
 */
export function getWeekStart(dateStr: string): string {
  const isoDay = getIsoWeekday(dateStr);
  return addDays(dateStr, -(isoDay - 1));
}

/**
 * Returns all 7 YYYY-MM-DD date keys (Mon..Sun) for the week containing anchorDateStr.
 */
export function getWeekDates(anchorDateStr: string): string[] {
  const monday = getWeekStart(anchorDateStr);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/**
 * Returns all YYYY-MM-DD date keys in a given year and 0-indexed month (0..11).
 */
export function getMonthDates(year: number, monthIndex0: number): string[] {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) =>
    `${year}-${pad2(monthIndex0 + 1)}-${pad2(i + 1)}`
  );
}

export interface CalendarCell {
  date: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
}

/**
 * Builds a Monday-first calendar grid (35 or 42 cells) for a given month.
 */
export function getMonthCalendarGrid(year: number, monthIndex0: number): CalendarCell[] {
  const firstDayKey = `${year}-${pad2(monthIndex0 + 1)}-01`;
  const firstIsoDay = getIsoWeekday(firstDayKey); // 1..7
  const leadingDays = firstIsoDay - 1;
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const totalSlots = leadingDays + daysInMonth;
  const rows = Math.ceil(totalSlots / 7);
  const totalCells = rows * 7;

  const gridStart = addDays(firstDayKey, -leadingDays);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dateKey = addDays(gridStart, i);
    const parsed = parseDateKey(dateKey);
    cells.push({
      date: dateKey,
      dayOfMonth: parsed.getDate(),
      inCurrentMonth: parsed.getFullYear() === year && parsed.getMonth() === monthIndex0,
    });
  }
  return cells;
}

export function compareDateKeys(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function getMonthKey(year: number, monthIndex0: number): string {
  return `${year}-${pad2(monthIndex0 + 1)}`;
}
