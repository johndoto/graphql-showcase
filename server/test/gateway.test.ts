import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { createGateway } from '../src/gateway.ts';
import { startProjectsApi } from '../src/services/projects-api.ts';

interface GraphQLResult {
  data?: Record<string, any> | null;
  errors?: { message: string; path?: (string | number)[]; extensions?: { code?: string } }[];
  extensions?: { servicesCalled?: Record<string, number> };
}

let projectsApi: Server;
let gateway: ReturnType<typeof createGateway>;

before(async () => {
  projectsApi = await startProjectsApi(0);
  const { port } = projectsApi.address() as AddressInfo;
  gateway = createGateway({ projectsApiUrl: `http://127.0.0.1:${port}`, logging: false });
});

after(() => {
  projectsApi.close();
});

async function query(document: string, token?: string): Promise<GraphQLResult> {
  const response = await gateway.fetch('http://localhost/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: document }),
  });
  return (await response.json()) as GraphQLResult;
}

const codes = (result: GraphQLResult) => (result.errors ?? []).map((e) => e.extensions?.code);

describe('one endpoint, several services', () => {
  test('a single query pulls from the HR db, the Projects REST API and Payroll', async () => {
    const result = await query(
      '{ employee(id: "e3") { name department { name } projects { name } salary { amount } } }',
      'ada-token',
    );
    assert.equal(result.errors, undefined);
    assert.deepEqual(result.data?.employee, {
      name: 'Bob Brooks',
      department: { name: 'Engineering' },
      projects: [{ name: 'Customer Portal' }, { name: 'Mobile App' }],
      salary: { amount: 152000 },
    });
    assert.deepEqual(Object.keys(result.extensions?.servicesCalled ?? {}).sort(), [
      'hr-db',
      'payroll',
      'projects-api',
    ]);
  });

  test('only the services a query needs get called', async () => {
    const result = await query('{ departments { name } }');
    assert.deepEqual(result.extensions?.servicesCalled, { 'hr-db': 1 });
  });
});

describe('RBAC', () => {
  test('anonymous callers can read public data', async () => {
    const result = await query('{ me { name } departments { name headcount } projects { name } }');
    assert.equal(result.errors, undefined);
    assert.equal(result.data?.me, null);
    assert.equal(result.data?.departments.length, 3);
    assert.equal(result.data?.projects.length, 3);
  });

  test('anonymous callers are told to sign in for staff data', async () => {
    const result = await query('{ employees { name } }');
    assert.equal(result.data?.employees, null);
    assert.deepEqual(codes(result), ['UNAUTHENTICATED']);
  });

  test('an unknown token is treated as anonymous', async () => {
    const result = await query('{ me { name } employees { name } }', 'made-up-token');
    assert.equal(result.data?.me, null);
    assert.deepEqual(codes(result), ['UNAUTHENTICATED']);
  });

  test('employees see the directory but not salaries, and the rest of the query still works', async () => {
    const result = await query('{ employees { name salary { amount } } }', 'alice-token');
    assert.equal(result.data?.employees.length, 5);
    assert.ok(result.data?.employees.every((e: { salary: unknown }) => e.salary === null));
    assert.ok(codes(result).every((code) => code === 'FORBIDDEN'));
    assert.equal(result.extensions?.servicesCalled?.payroll, undefined, 'denied fields never reach Payroll');
  });

  test('HR sees salaries but not the admin-only payroll summary', async () => {
    const result = await query(
      '{ employee(id: "e2") { salary { amount } } payrollSummary { totalAnnual } }',
      'hank-token',
    );
    assert.equal(result.data?.employee.salary.amount, 118000);
    assert.equal(result.data?.payrollSummary, null);
    assert.deepEqual(codes(result), ['FORBIDDEN']);
  });

  test('admins see budgets and the payroll summary', async () => {
    const result = await query(
      '{ projects { budget } payrollSummary { totalAnnual averageSalary byDepartment { department { name } totalAnnual } } }',
      'ada-token',
    );
    assert.equal(result.errors, undefined);
    assert.deepEqual(
      result.data?.projects.map((p: { budget: number }) => p.budget),
      [250000, 120000, 40000],
    );
    assert.equal(result.data?.payrollSummary.totalAnnual, 701000);
    assert.equal(result.data?.payrollSummary.averageSalary, 140200);
    assert.deepEqual(result.data?.payrollSummary.byDepartment, [
      { department: { name: 'Engineering' }, totalAnnual: 480000 },
      { department: { name: 'Design' }, totalAnnual: 124000 },
      { department: { name: 'People Ops' }, totalAnnual: 97000 },
    ]);
  });
});
