import type { Context } from './context.ts';
import type { Department, Employee } from './services/hr.ts';
import type { ProjectRecord } from './services/projects-api.ts';

/**
 * Resolvers are where the "mesh" happens. Each field says where its data
 * lives; GraphQL walks the query and calls only what was asked for.
 *
 *   Employee.department  -> HR database
 *   Employee.projects    -> Projects REST API (HTTP)
 *   Employee.salary      -> Payroll service
 *
 * Access rules are not here: they live in schema.graphql (@auth).
 */
export const resolvers = {
  Query: {
    me: (_: unknown, __: unknown, ctx: Context) => ctx.viewer,
    departments: (_: unknown, __: unknown, ctx: Context) => ctx.services.hr.listDepartments(),
    department: (_: unknown, args: { id: string }, ctx: Context) =>
      ctx.services.hr.getDepartment(args.id),
    employees: (_: unknown, __: unknown, ctx: Context) => ctx.services.hr.listEmployees(),
    employee: (_: unknown, args: { id: string }, ctx: Context) =>
      ctx.services.hr.getEmployee(args.id),
    projects: (_: unknown, __: unknown, ctx: Context) => ctx.services.projects.list(),

    async payrollSummary(_: unknown, __: unknown, ctx: Context) {
      const [salaries, employees, departments] = await Promise.all([
        ctx.services.payroll.listSalaries(),
        ctx.services.hr.listEmployees(),
        ctx.services.hr.listDepartments(),
      ]);
      const departmentOf = new Map(employees.map((e) => [e.id, e.departmentId]));
      const totalAnnual = salaries.reduce((sum, s) => sum + s.amount, 0);

      return {
        totalAnnual,
        averageSalary: salaries.length ? Math.round(totalAnnual / salaries.length) : 0,
        byDepartment: departments.map((department) => ({
          department,
          totalAnnual: salaries
            .filter((s) => departmentOf.get(s.employeeId) === department.id)
            .reduce((sum, s) => sum + s.amount, 0),
        })),
      };
    },
  },

  Department: {
    headcount: async (department: Department, _: unknown, ctx: Context) =>
      (await ctx.services.hr.listEmployees({ departmentId: department.id })).length,
    employees: (department: Department, _: unknown, ctx: Context) =>
      ctx.services.hr.listEmployees({ departmentId: department.id }),
  },

  Employee: {
    department: (employee: Employee, _: unknown, ctx: Context) =>
      ctx.services.hr.getDepartment(employee.departmentId),
    manager: (employee: Employee, _: unknown, ctx: Context) =>
      employee.managerId ? ctx.services.hr.getEmployee(employee.managerId) : null,
    projects: (employee: Employee, _: unknown, ctx: Context) =>
      ctx.services.projects.forMember(employee.id),
    salary: (employee: Employee, _: unknown, ctx: Context) =>
      ctx.services.payroll.getSalary(employee.id),
  },

  Project: {
    async members(project: ProjectRecord, _: unknown, ctx: Context) {
      const members = await Promise.all(project.memberIds.map((id) => ctx.services.hr.getEmployee(id)));
      return members.filter((member): member is Employee => member !== null);
    },
  },
};
