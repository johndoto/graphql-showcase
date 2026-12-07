import { useEffect, useState } from 'react';
import { runQuery, type GraphQLResponse, type RequestOptions } from './graphql.ts';
import { TEAM_DIRECTORY_QUERY } from './queries.ts';
import { ServicesCalled } from './ServicesCalled.tsx';

interface DirectoryData {
  departments: {
    id: string;
    name: string;
    headcount: number;
    employees:
      | {
          id: string;
          name: string;
          title: string;
          email: string;
          projects: { name: string; status: string }[];
          salary: { amount: number; currency: string } | null;
        }[]
      | null;
  }[];
}

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);

/**
 * A "normal" product page. It runs one query and renders whatever the server
 * allowed: fields the current role can't see come back as null, and the page
 * shows a lock instead. No role logic lives in the frontend.
 */
export function TeamDirectory({ request }: { request: RequestOptions }) {
  const { token, batching } = request;
  const [result, setResult] = useState<GraphQLResponse<DirectoryData> | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFailure(null);
    runQuery<DirectoryData>(TEAM_DIRECTORY_QUERY, { token, batching })
      .then((response) => {
        if (!cancelled) setResult(response);
      })
      .catch((error: unknown) => {
        if (!cancelled) setFailure(error instanceof Error ? error.message : String(error));
      });
    return () => {
      cancelled = true;
    };
  }, [token, batching]);

  if (failure) {
    return <p className="error-banner">Could not reach the gateway: {failure}. Is the server running?</p>;
  }
  if (!result) {
    return <p className="muted">Loading…</p>;
  }

  const deniedCount = result.errors?.length ?? 0;

  return (
    <section>
      <div className="explainer">
        <p>
          This whole page is <strong>one GraphQL query</strong>. Switch roles above and watch the same
          query return more or less data.
        </p>
        <details>
          <summary>Show the query</summary>
          <pre className="code">{TEAM_DIRECTORY_QUERY}</pre>
        </details>
        <ServicesCalled calls={result.extensions?.servicesCalled} />
        {deniedCount > 0 ? (
          <p className="muted">
            The server withheld {deniedCount} field{deniedCount === 1 ? '' : 's'} for this role (see{' '}
            <code>errors</code> in the Query explorer).
          </p>
        ) : null}
      </div>

      <div className="departments">
        {(result.data?.departments ?? []).map((department) => (
          <article key={department.id} className="card">
            <h2>
              {department.name}{' '}
              <span className="muted">
                · {department.headcount} {department.headcount === 1 ? 'person' : 'people'}
              </span>
            </h2>

            {department.employees ? (
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Projects</th>
                    <th>Salary</th>
                  </tr>
                </thead>
                <tbody>
                  {department.employees.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <div>{employee.name}</div>
                        <div className="muted small">
                          {employee.title} · {employee.email}
                        </div>
                      </td>
                      <td>
                        {employee.projects.length > 0 ? (
                          employee.projects.map((project) => (
                            <span key={project.name} className={`tag tag-${project.status.toLowerCase()}`}>
                              {project.name}
                            </span>
                          ))
                        ) : (
                          <span className="muted">none</span>
                        )}
                      </td>
                      <td>
                        {employee.salary ? (
                          money(employee.salary.amount, employee.salary.currency)
                        ) : (
                          <span className="locked">🔒 HR / Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="locked">🔒 Sign in as staff to see who works here.</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
