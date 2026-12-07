import type { ServiceTracker } from './tracker.ts';

/**
 * Stand-in for an HR database (think Postgres). In-memory so the example runs
 * with zero setup; the gateway only sees the async functions below, so swapping
 * in a real database would not change the GraphQL layer at all.
 */

export interface Department {
  id: string;
  name: string;
}

export interface Employee {
  id: string;
  name: string;
  title: string;
  email: string;
  departmentId: string;
  managerId: string | null;
}

const departments: Department[] = [
  { id: 'd1', name: 'Engineering' },
  { id: 'd2', name: 'Design' },
  { id: 'd3', name: 'People Ops' },
];

const employees: Employee[] = [
  { id: 'e1', name: 'Ada Admin', title: 'CTO', email: 'ada@example.com', departmentId: 'd1', managerId: null },
  { id: 'e2', name: 'Alice Anders', title: 'Software Engineer', email: 'alice@example.com', departmentId: 'd1', managerId: 'e1' },
  { id: 'e3', name: 'Bob Brooks', title: 'Senior Engineer', email: 'bob@example.com', departmentId: 'd1', managerId: 'e1' },
  { id: 'e4', name: 'Dana Diaz', title: 'Product Designer', email: 'dana@example.com', departmentId: 'd2', managerId: 'e1' },
  { id: 'e5', name: 'Hank Hughes', title: 'HR Partner', email: 'hank@example.com', departmentId: 'd3', managerId: 'e1' },
];

/**
 * Every lookup takes a list of ids, like `SELECT ... WHERE id IN (...)`.
 * That is what lets DataLoader (src/loaders.ts) fetch many rows in one call.
 */
export function createHrService(tracker: ServiceTracker) {
  return {
    async listDepartments(): Promise<Department[]> {
      tracker.record('hr-db');
      return departments;
    },
    async getDepartments(ids: readonly string[]): Promise<Department[]> {
      tracker.record('hr-db');
      return departments.filter((d) => ids.includes(d.id));
    },
    async listEmployees(): Promise<Employee[]> {
      tracker.record('hr-db');
      return employees;
    },
    async getEmployees(ids: readonly string[]): Promise<Employee[]> {
      tracker.record('hr-db');
      return employees.filter((e) => ids.includes(e.id));
    },
    async listEmployeesInDepartments(departmentIds: readonly string[]): Promise<Employee[]> {
      tracker.record('hr-db');
      return employees.filter((e) => departmentIds.includes(e.departmentId));
    },
  };
}

export type HrService = ReturnType<typeof createHrService>;
