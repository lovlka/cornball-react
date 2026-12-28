/** Scores are filed under the UTC month they were saved in, as YYYY-MM. */
export function currentPeriod(now = new Date()): string {
  return now.toISOString().slice(0, 7);
}

export function today(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addMonths(period: string, months: number): string {
  const [year, month] = period.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 7);
}

/** A date inside the period that formats to the right month in any time zone. */
export function periodDate(period: string): Date {
  const [year, month] = period.split('-').map(Number) as [number, number];
  return new Date(year, month - 1, 15);
}
