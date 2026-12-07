import type { Viewer } from './auth.ts';
import { createHrService, type HrService } from './services/hr.ts';
import { createPayrollService, type PayrollService } from './services/payroll.ts';
import { createProjectsClient, type ProjectsClient } from './services/projects-client.ts';
import { ServiceTracker } from './services/tracker.ts';

/** Everything a resolver can reach. Built fresh for every request. */
export interface Context {
  viewer: Viewer | null;
  tracker: ServiceTracker;
  services: {
    hr: HrService;
    payroll: PayrollService;
    projects: ProjectsClient;
  };
}

export function createContext(viewer: Viewer | null, projectsApiUrl: string): Context {
  const tracker = new ServiceTracker();
  return {
    viewer,
    tracker,
    services: {
      hr: createHrService(tracker),
      payroll: createPayrollService(tracker),
      projects: createProjectsClient(projectsApiUrl, tracker),
    },
  };
}
