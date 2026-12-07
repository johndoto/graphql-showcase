import { useState } from 'react';
import { QueryExplorer } from './QueryExplorer.tsx';
import { DEMO_USERS } from './roles.ts';
import { TeamDirectory } from './TeamDirectory.tsx';

type Tab = 'directory' | 'explorer';

export function App() {
  const [userIndex, setUserIndex] = useState(0);
  const [tab, setTab] = useState<Tab>('directory');
  const user = DEMO_USERS[userIndex];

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
        {tab === 'directory' ? <TeamDirectory token={user.token} /> : <QueryExplorer token={user.token} />}
      </main>
    </div>
  );
}
