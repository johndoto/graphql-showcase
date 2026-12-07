import DataLoader from 'dataloader';
import type { Services } from './context.ts';
import type { Department, Employee } from './services/hr.ts';
import type { Salary } from './services/payroll.ts';
import type { ProjectRecord } from './services/projects-api.ts';

/**
 * The fix for the N+1 problem.
 *
 * GraphQL resolves a field once per parent. Ask for `employees { projects }` and
 * the `projects` resolver runs once per employee: 1 call for the list + N calls
 * for the children. Nest one more level and it multiplies.
 *
 * A DataLoader collects every `.load(id)` made in the same tick, then calls the
 * batch function once with all the ids. It also caches by id for the rest of
 * the request, so the same employee is never fetched twice.
 *
 * Loaders are built per request (in context.ts) so one user's cache never
 * serves another user's request.
 *
 * `batching: false` exists only for the demo: it turns off batching and caching,
 * so every `.load()` becomes its own upstream call, just like resolvers that
 * call the services directly. Send `x-batching: off` to see the difference.
 */
export function createLoaders(services: Services, { batching }: { batching: boolean }) {
  const options = batching ? {} : { batch: false, cache: false };

  /** Batch functions must return one result per key, in the same order as the keys. */
  const byKey = <T, K>(keys: readonly K[], rows: T[], keyOf: (row: T) => K) => {
    const found = new Map(rows.map((row) => [keyOf(row), row]));
    return keys.map((key) => found.get(key) ?? null);
  };

  return {
    employee: new DataLoader<string, Employee | null>(
      async (ids) => byKey(ids, await services.hr.getEmployees(ids), (e) => e.id),
      options,
    ),

    department: new DataLoader<string, Department | null>(
      async (ids) => byKey(ids, await services.hr.getDepartments(ids), (d) => d.id),
      options,
    ),

    employeesByDepartment: new DataLoader<string, Employee[]>(async (departmentIds) => {
      const employees = await services.hr.listEmployeesInDepartments(departmentIds);
      return departmentIds.map((id) => employees.filter((e) => e.departmentId === id));
    }, options),

    projectsByMember: new DataLoader<string, ProjectRecord[]>(async (employeeIds) => {
      const projects = await services.projects.forMembers(employeeIds);
      return employeeIds.map((id) => projects.filter((p) => p.memberIds.includes(id)));
    }, options),

    salary: new DataLoader<string, Salary | null>(
      async (employeeIds) =>
        byKey(employeeIds, await services.payroll.getSalaries(employeeIds), (s) => s.employeeId),
      options,
    ),
  };
}

export type Loaders = ReturnType<typeof createLoaders>;
