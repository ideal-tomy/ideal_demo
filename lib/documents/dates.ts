export function formatPeriodLabel(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月分`;
}

export function formatIssueMonth(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

export function dayInMonth(year: number, month: number, day: number): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  const safeDay = Math.min(Math.max(day, 1), lastDay);
  return new Date(year, month, safeDay);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function resolveIssueDate(
  issueDayOfMonth: number | undefined,
  reference = new Date(),
): string {
  const day = issueDayOfMonth ?? reference.getDate();
  return toIsoDate(dayInMonth(reference.getFullYear(), reference.getMonth(), day));
}

export function resolvePaymentDueDate(
  paymentDayOfMonth: number | undefined,
  reference = new Date(),
): string | undefined {
  if (!paymentDayOfMonth) return undefined;
  return toIsoDate(
    dayInMonth(reference.getFullYear(), reference.getMonth(), paymentDayOfMonth),
  );
}
