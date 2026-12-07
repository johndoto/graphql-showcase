export type ServiceName = 'hr-db' | 'projects-api' | 'payroll';

/**
 * Counts calls to each upstream service during one GraphQL request.
 * The gateway returns the counts in `extensions.servicesCalled`, so the
 * frontend can show how one query fanned out across several backends.
 */
export class ServiceTracker {
  private readonly calls = new Map<ServiceName, number>();

  record(service: ServiceName): void {
    this.calls.set(service, (this.calls.get(service) ?? 0) + 1);
  }

  summary(): Record<string, number> {
    return Object.fromEntries(this.calls);
  }
}
