import { createServer, type Server } from 'node:http';

/**
 * A real, separate REST microservice for projects. It knows nothing about
 * GraphQL: it just answers plain HTTP. The gateway calls it over the network,
 * the same way it would call any team's existing REST API.
 *
 *   GET /projects                     all projects
 *   GET /projects?memberIds=e2,e3     projects any of these employees work on
 *   GET /projects/:id                 one project
 *
 * The `memberIds` list is what makes batching possible: one request can answer
 * for a whole page of employees instead of one request per employee.
 */

export interface ProjectRecord {
  id: string;
  name: string;
  status: 'PLANNING' | 'ACTIVE' | 'DONE';
  budget: number;
  memberIds: string[];
}

const projects: ProjectRecord[] = [
  { id: 'p1', name: 'Customer Portal', status: 'ACTIVE', budget: 250000, memberIds: ['e2', 'e3', 'e4'] },
  { id: 'p2', name: 'Mobile App', status: 'PLANNING', budget: 120000, memberIds: ['e3', 'e4'] },
  { id: 'p3', name: 'Internal Tools', status: 'DONE', budget: 40000, memberIds: ['e2'] },
];

export function startProjectsApi(port: number): Promise<Server> {
  const server = createServer((req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method !== 'GET') {
      send(405, { error: 'method not allowed' });
      return;
    }

    const url = new URL(req.url ?? '/', 'http://localhost');

    if (url.pathname === '/projects') {
      const memberIds = url.searchParams.get('memberIds')?.split(',');
      send(
        200,
        memberIds ? projects.filter((p) => p.memberIds.some((id) => memberIds.includes(id))) : projects,
      );
      return;
    }

    const match = url.pathname.match(/^\/projects\/([^/]+)$/);
    const project = match ? projects.find((p) => p.id === match[1]) : undefined;
    if (project) {
      send(200, project);
      return;
    }

    send(404, { error: 'not found' });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => resolve(server));
  });
}
