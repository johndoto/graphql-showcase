import type { ProjectRecord } from './projects-api.ts';
import type { ServiceTracker } from './tracker.ts';

/** How the gateway talks to the Projects REST API: plain fetch over HTTP. */
export function createProjectsClient(baseUrl: string, tracker: ServiceTracker) {
  async function get<T>(path: string): Promise<T> {
    tracker.record('projects-api');
    const res = await fetch(new URL(path, baseUrl));
    if (!res.ok) {
      throw new Error(`Projects API returned ${res.status} for ${path}`);
    }
    return (await res.json()) as T;
  }

  return {
    list: () => get<ProjectRecord[]>('/projects'),
    forMembers: (employeeIds: readonly string[]) =>
      get<ProjectRecord[]>(`/projects?memberIds=${employeeIds.map(encodeURIComponent).join(',')}`),
  };
}

export type ProjectsClient = ReturnType<typeof createProjectsClient>;
