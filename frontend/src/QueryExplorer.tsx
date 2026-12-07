import { useState } from 'react';
import { runQuery, type GraphQLResponse, type RequestOptions } from './graphql.ts';
import { EXAMPLE_QUERIES } from './queries.ts';
import { ServicesCalled } from './ServicesCalled.tsx';

/** Pick an example (or write your own), run it as the current role, see the raw response. */
export function QueryExplorer({ request }: { request: RequestOptions }) {
  const { token, batching } = request;
  const [selected, setSelected] = useState(0);
  const [query, setQuery] = useState(EXAMPLE_QUERIES[0].query);
  const [result, setResult] = useState<GraphQLResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  function choose(index: number) {
    setSelected(index);
    setQuery(EXAMPLE_QUERIES[index].query);
    setResult(null);
  }

  async function run() {
    setRunning(true);
    setFailure(null);
    try {
      setResult(await runQuery(query, { token, batching }));
    } catch (error: unknown) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="explorer">
      <aside className="examples">
        {EXAMPLE_QUERIES.map((example, index) => (
          <button
            key={example.title}
            className={index === selected ? 'example active' : 'example'}
            onClick={() => choose(index)}
          >
            <strong>{example.title}</strong>
            <span>{example.description}</span>
          </button>
        ))}
      </aside>

      <div className="editor">
        <div className="request-line">
          <code>
            POST /graphql{token ? `  ·  Authorization: Bearer ${token}` : '  ·  (no Authorization header)'}
            {batching ? '' : '  ·  x-batching: off'}
          </code>
          <button className="run" onClick={run} disabled={running}>
            {running ? 'Running…' : 'Run query ▶'}
          </button>
        </div>
        <textarea
          className="code query-input"
          value={query}
          spellCheck={false}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) run();
          }}
        />

        {failure ? <p className="error-banner">Could not reach the gateway: {failure}</p> : null}

        {result ? (
          <div className="response">
            <ServicesCalled calls={result.extensions?.servicesCalled} />
            {result.errors?.length ? (
              <ul className="errors">
                {result.errors.map((error, index) => (
                  <li key={index}>
                    <span className="code-badge">{error.extensions?.code ?? 'ERROR'}</span>
                    {error.message}
                    {error.path ? <span className="muted"> at {error.path.join('.')}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            <pre className="code">{JSON.stringify({ data: result.data }, null, 2)}</pre>
          </div>
        ) : (
          <p className="muted">Ctrl+Enter or the button runs the query as the role selected above.</p>
        )}
      </div>
    </section>
  );
}
