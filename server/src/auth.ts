export type Role = 'EMPLOYEE' | 'HR' | 'ADMIN';

export interface Viewer {
  id: string;
  name: string;
  roles: Role[];
}

/**
 * Demo-only "auth": a fixed token per user. A real API would verify a signed
 * JWT (or session cookie) here and read the roles from its claims. Everything
 * downstream only cares about the resulting Viewer, so that swap is local.
 */
const DEMO_TOKENS: Record<string, Viewer> = {
  'alice-token': { id: 'e2', name: 'Alice Anders', roles: ['EMPLOYEE'] },
  'hank-token': { id: 'e5', name: 'Hank Hughes', roles: ['EMPLOYEE', 'HR'] },
  'ada-token': { id: 'e1', name: 'Ada Admin', roles: ['EMPLOYEE', 'ADMIN'] },
};

/** Reads `Authorization: Bearer <token>`. No header or unknown token means anonymous. */
export function viewerFromRequest(request: Request): Viewer | null {
  const header = request.headers.get('authorization') ?? '';
  const match = header.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return null;
  }
  return DEMO_TOKENS[match[1]] ?? null;
}
