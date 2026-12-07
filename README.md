# GraphQL Showcase

A small, runnable example of why GraphQL is handy for frontends:

- **One endpoint.** The browser only ever calls `POST /graphql`. Behind it sit three
  different backends: an HR database, a Projects REST microservice, and a Payroll service.
- **Ask for exactly what you need.** A query reads like a shape of the data you want, and the
  gateway calls only the services needed to fill it in.
- **Access rules live in the schema.** Fields are tagged `@auth(requires: [...])`. If your role
  can't see a field, it comes back `null` with an error, and the rest of the query still works.

![Team directory as an HR user](docs/team-directory-hr.png)

## Run it

Needs **Node 26** (the current LTS). The repo has an `.nvmrc`, and `.npmrc` sets
`engine-strict`, so `npm install` refuses older versions.

```bash
nvm use        # or install Node 26 another way
npm install
npm run dev
```

| URL | What |
| --- | --- |
| http://localhost:5173 | The frontend (React + Vite) |
| http://localhost:4000/graphql | The GraphQL gateway. Open it in a browser for GraphiQL |
| http://localhost:4001/projects | The Projects REST API on its own, for comparison |

Other scripts: `npm test` (server tests), `npm run typecheck`, `npm run build`.

## How it fits together

```mermaid
flowchart LR
  FE["frontend/<br/>React app"] -- "POST /graphql<br/>Authorization: Bearer …" --> GW

  subgraph server/
    GW["GraphQL gateway<br/>(GraphQL Yoga)<br/>schema + @auth + resolvers"]
    HR[("HR database<br/>departments, employees")]
    PAY[("Payroll service<br/>salaries")]
  end

  PROJ["Projects REST API<br/>:4001 (separate HTTP service)"]

  GW --> HR
  GW --> PAY
  GW -- "HTTP GET /projects" --> PROJ
```

The HR and Payroll "services" are in-memory so the repo runs with zero setup, and the Projects
API is a real HTTP server that the gateway calls with `fetch`. In a real system these would be
a Postgres database, a third-party payroll SaaS, another team's REST API, and so on. The
GraphQL layer doesn't care: each one is just an async function behind a resolver.

### One query, three services

```graphql
{
  employee(id: "e3") {
    name
    department { name }        # HR database
    projects { name status }   # Projects REST API, over HTTP
    salary { amount }          # Payroll service
  }
}
```

Without GraphQL, a frontend would make three calls to three APIs and stitch the results
together itself. Here it is one request, and the response tells you which services were hit:

```json
{
  "data": { "employee": { "name": "Bob Brooks", "...": "..." } },
  "extensions": { "servicesCalled": { "hr-db": 2, "projects-api": 1, "payroll": 1 } }
}
```

(`servicesCalled` is a small plugin in this repo, there to make the fan-out visible. It is not
a GraphQL built-in.)

## Role-based access (RBAC)

The frontend has four demo users. Each sends a different bearer token, and the server maps it
to roles in [`server/src/auth.ts`](server/src/auth.ts):

| User | Token | Roles |
| --- | --- | --- |
| Anonymous | *(none)* | none |
| Alice | `alice-token` | `EMPLOYEE` |
| Hank | `hank-token` | `EMPLOYEE`, `HR` |
| Ada | `ada-token` | `EMPLOYEE`, `ADMIN` |

The rules are written in the schema itself ([`server/src/schema.graphql`](server/src/schema.graphql)):

```graphql
type Employee {
  name: String!
  projects: [Project!]!
  salary: Salary @auth(requires: [HR, ADMIN])
}

type Query {
  departments: [Department!]!                          # public
  employees: [Employee!] @auth(requires: [EMPLOYEE])
  payrollSummary: PayrollSummary @auth(requires: [ADMIN])
}
```

What each role gets:

| Data | Anonymous | Employee | HR | Admin |
| --- | :-: | :-: | :-: | :-: |
| Departments, projects | ✅ | ✅ | ✅ | ✅ |
| Staff directory, project members | ❌ | ✅ | ✅ | ✅ |
| Salaries | ❌ | ❌ | ✅ | ✅ |
| Project budgets, payroll summary | ❌ | ❌ | ❌ | ✅ |

[`server/src/auth-directive.ts`](server/src/auth-directive.ts) turns the directive into a
check that runs **before** the field's resolver. A denied field never reaches its backend
(Alice's query above never calls Payroll at all), and the response says why:

```json
{
  "errors": [{
    "message": "Employee.salary requires one of these roles: HR, ADMIN.",
    "path": ["employee", "salary"],
    "extensions": { "code": "FORBIDDEN" }
  }],
  "data": { "employee": { "name": "Bob Brooks", "salary": null } }
}
```

The frontend has no role logic. The Team directory page sends the same query for every user
and renders whatever comes back, showing a lock where a field is `null`.

![Query explorer as an employee](docs/query-explorer-employee.png)

## The N+1 problem (and DataLoader)

GraphQL runs a field's resolver **once per parent object**. That makes a naive resolver
dangerous inside a list:

```ts
// Looks harmless...
Employee: {
  projects: (employee, _, ctx) => ctx.services.projects.forMembers([employee.id]),
}
```

```graphql
{ employees { projects { name } } }   # 1 call for the list + 1 HTTP call PER employee
```

That's **1 + N** calls. Nest another list (`projects { members { name } }`) and it multiplies.
The "N+1 explosion" query in the explorer walks departments → employees → projects → members,
and with the naive pattern it makes **23 upstream calls** for 5 employees. Real data with
hundreds of rows means hundreds or thousands of requests for one page.

The fix is [DataLoader](https://github.com/graphql/dataloader). Resolvers ask a loader for
*one* id, the loader waits until the end of the current tick, then calls the service *once* with
every id it collected (and caches each result for the rest of the request):

```ts
// server/src/loaders.ts
projectsByMember: new DataLoader(async (employeeIds) => {
  const projects = await services.projects.forMembers(employeeIds); // GET /projects?memberIds=e1,e2,...
  return employeeIds.map((id) => projects.filter((p) => p.memberIds.includes(id)));
}),

// server/src/resolvers.ts
Employee: {
  projects: (employee, _, ctx) => ctx.loaders.projectsByMember.load(employee.id),
}
```

Same query, same answer, **4 calls instead of 23**: one per service per level of nesting,
however many rows there are. The backends have to support batch lookups for this to work, which
is why the HR service takes `getEmployees(ids)` and the Projects API accepts `?memberIds=a,b,c`.

**See it yourself:** the frontend has a **DataLoader batching** switch. Turning it off sends
`x-batching: off`, and the server builds the same loaders with batching and caching disabled
(`{ batch: false, cache: false }`), so every `.load()` becomes its own upstream call, exactly
like the naive resolver above. Watch the call counter:

| Batching on | Batching off |
| --- | --- |
| ![4 upstream calls with DataLoader](docs/n-plus-one-batched.png) | ![23 upstream calls without it](docs/n-plus-one-unbatched.png) |

The tests in `server/test/gateway.test.ts` pin these numbers: 23 calls → 4 for the nested
query, and the Team directory page (as HR) drops from 17 to 4 (one call per service). Apollo's guide
[Handling the N+1 problem](https://www.apollographql.com/docs/graphos/schema-design/guides/handling-n-plus-one)
covers the same idea in more depth.

> The switch is for the demo only. A real server would always batch, not let a client turn it off.

## Try it with curl

```bash
# Public
curl -s localhost:4000/graphql -H 'content-type: application/json' \
  -d '{"query":"{ departments { name headcount } }"}'

# Same endpoint, different role, different answer
curl -s localhost:4000/graphql -H 'content-type: application/json' \
  -H 'authorization: Bearer hank-token' \
  -d '{"query":"{ employees { name salary { amount } } }"}'
```

## Where things are

```
server/
  src/
    schema.graphql        the API contract, including @auth rules
    resolvers.ts          which service each field comes from
    auth-directive.ts     enforces @auth
    loaders.ts            DataLoaders: batch per-parent lookups (N+1 fix)
    auth.ts               bearer token -> user + roles (demo tokens)
    gateway.ts            wires it together with GraphQL Yoga
    index.ts              starts the Projects API and the gateway
    services/
      hr.ts               "HR database" (in-memory)
      payroll.ts          "Payroll service" (in-memory)
      projects-api.ts     Projects REST microservice (real HTTP server)
      projects-client.ts  how the gateway calls it (fetch)
  test/gateway.test.ts    RBAC + multi-service tests
frontend/
  src/
    graphql.ts            the entire client: one fetch call
    TeamDirectory.tsx     a normal page built from one query
    QueryExplorer.tsx     run example queries as any role
```

## Going to production

This is deliberately small. A real deployment would add:

- **Real auth:** verify a signed JWT or session in `auth.ts` instead of fixed tokens.
- **Query limits:** depth/complexity limits or persisted queries so clients can't send huge queries.
- **Federation or a mesh tool** (Apollo Federation, GraphQL Mesh, Hive Gateway) once several
  teams own their own parts of the graph.

## License

MIT
