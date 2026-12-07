import type { ServiceTracker } from './tracker.ts';

/**
 * Stand-in for a payroll system (often a third-party SaaS). It holds the most
 * sensitive data in the example, so the schema locks it down with @auth.
 */

export interface Salary {
  employeeId: string;
  amount: number;
  currency: string;
  lastReview: string;
}

const salaries: Salary[] = [
  { employeeId: 'e1', amount: 210000, currency: 'USD', lastReview: '2026-01-15' },
  { employeeId: 'e2', amount: 118000, currency: 'USD', lastReview: '2026-03-01' },
  { employeeId: 'e3', amount: 152000, currency: 'USD', lastReview: '2026-03-01' },
  { employeeId: 'e4', amount: 124000, currency: 'USD', lastReview: '2026-02-10' },
  { employeeId: 'e5', amount: 97000, currency: 'USD', lastReview: '2026-04-20' },
];

export function createPayrollService(tracker: ServiceTracker) {
  return {
    async getSalaries(employeeIds: readonly string[]): Promise<Salary[]> {
      tracker.record('payroll');
      return salaries.filter((s) => employeeIds.includes(s.employeeId));
    },
    async listSalaries(): Promise<Salary[]> {
      tracker.record('payroll');
      return salaries;
    },
  };
}

export type PayrollService = ReturnType<typeof createPayrollService>;
