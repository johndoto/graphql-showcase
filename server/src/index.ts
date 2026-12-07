import { createServer } from 'node:http';
import { createGateway } from './gateway.ts';
import { startProjectsApi } from './services/projects-api.ts';

const PORT = Number(process.env.PORT ?? 4000);
const PROJECTS_PORT = Number(process.env.PROJECTS_PORT ?? 4001);

// 1. The Projects REST microservice runs on its own port, like any other team's API.
await startProjectsApi(PROJECTS_PORT);
console.log(`Projects REST API  http://localhost:${PROJECTS_PORT}/projects`);

// 2. The GraphQL gateway: one endpoint in front of HR, Projects and Payroll.
const gateway = createGateway({ projectsApiUrl: `http://127.0.0.1:${PROJECTS_PORT}` });
createServer(gateway).listen(PORT, () => {
  console.log(`GraphQL gateway    http://localhost:${PORT}/graphql  (open it for GraphiQL)`);
});
