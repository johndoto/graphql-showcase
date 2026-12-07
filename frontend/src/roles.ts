/** Demo users. Each token maps to a user + roles on the server (server/src/auth.ts). */
export interface DemoUser {
  label: string;
  token: string | null;
  roles: string;
}

export const DEMO_USERS: DemoUser[] = [
  { label: 'Anonymous', token: null, roles: 'no roles' },
  { label: 'Alice (Employee)', token: 'alice-token', roles: 'EMPLOYEE' },
  { label: 'Hank (HR)', token: 'hank-token', roles: 'EMPLOYEE, HR' },
  { label: 'Ada (Admin)', token: 'ada-token', roles: 'EMPLOYEE, ADMIN' },
];
