import type { Viewer } from './auth.ts';
import { createLoaders, type Loaders } from './loaders.ts';
import { createHrService, type HrService } from './services/hr.ts';
import { createPayrollService, type PayrollService } from './services/payroll.ts';
import { createProjectsClient, type ProjectsClient } from './services/projects-client.ts';
import { ServiceTracker } from './services/tracker.ts';

export interface Services {
  hr: HrService;
  payroll: PayrollService;
  projects: ProjectsClient;
}

/** Everything a resolver can reach. Built fresh for every request. */
export interface Context {
  viewer: Viewer | null;
  tracker: ServiceTracker;
  services: Services;
  loaders: Loaders;
}

export function createContext(
  viewer: Viewer | null,
  projectsApiUrl: string,
  { batching }: { batching: boolean },
): Context {
  const tracker = new ServiceTracker();
  const services: Services = {
    hr: createHrService(tracker),
    payroll: createPayrollService(tracker),
    projects: createProjectsClient(projectsApiUrl, tracker),
  };
  return { viewer, tracker, services, loaders: createLoaders(services, { batching }) };
}
