const LABELS: Record<string, string> = {
  'hr-db': 'HR database',
  'projects-api': 'Projects REST API',
  payroll: 'Payroll service',
};

/** Shows which backends the gateway hit for one request (from `extensions.servicesCalled`). */
export function ServicesCalled({ calls }: { calls: Record<string, number> | undefined }) {
  const entries = Object.entries(calls ?? {});

  return (
    <div className="services">
      <span className="services-label">Services behind this one request:</span>
      {entries.length > 0 ? (
        entries.map(([service, count]) => (
          <span key={service} className={`chip chip-${service}`}>
            {LABELS[service] ?? service} <small>×{count}</small>
          </span>
        ))
      ) : (
        <span className="chip chip-none">none</span>
      )}
    </div>
  );
}
