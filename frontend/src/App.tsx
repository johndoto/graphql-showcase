import { useState } from 'react';
import type { RequestOptions } from './graphql.ts';
import { QueryExplorer } from './QueryExplorer.tsx';
import { DEMO_USERS } from './roles.ts';
import { TeamDirectory } from './TeamDirectory.tsx';

type Tab = 'directory' | 'explorer';

export function App() {
  const [userIndex, setUserIndex] = useState(0);
  const [batching, setBatching] = useState(true);
  const [tab, setTab] = useState<Tab>('directory');
  const request: RequestOptions = { token: DEMO_USERS[userIndex].token, batching };

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>GraphQL Showcase</h1>
          <p className="subtitle">
            One endpoint (<code>POST /graphql</code>) in front of an HR database, a Projects REST API
            and a Payroll service, with role-based access.
          </p>
        </div>

        <div className="controls">
          <fieldset className="roles">
            <legend>Signed in as</legend>
            {DEMO_USERS.map((demoUser, index) => (
              <label key={demoUser.label} className={index === userIndex ? 'role active' : 'role'}>
                <input
                  type="radio"
                  name="user"
                  checked={index === userIndex}
                  onChange={() => setUserIndex(index)}
                />
                <span className="role-name">{demoUser.label}</span>
                <span className="role-detail">{demoUser.roles}</span>
              </label>
            ))}
          </fieldset>

          <label className={batching ? 'batching' : 'batching off'}>
            <input type="checkbox" checked={batching} onChange={(event) => setBatching(event.target.checked)} />
            <span className="switch" aria-hidden="true" />
            <span>
              <strong>DataLoader batching {batching ? 'on' : 'off'}</strong>
              <span className="role-detail">
                {batching ? ' one call per service per level' : ' N+1: one call per parent object'}
              </span>
            </span>
          </label>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === 'directory' ? 'tab active' : 'tab'} onClick={() => setTab('directory')}>
          Team directory
        </button>
        <button className={tab === 'explorer' ? 'tab active' : 'tab'} onClick={() => setTab('explorer')}>
          Query explorer
        </button>
      </nav>

      <main>
        {tab === 'directory' ? <TeamDirectory request={request} /> : <QueryExplorer request={request} />}
      </main>
    </div>
  );
}
