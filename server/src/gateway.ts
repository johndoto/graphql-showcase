import { readFileSync } from 'node:fs';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { createYoga, type Plugin } from 'graphql-yoga';
import { viewerFromRequest } from './auth.ts';
import { applyAuthDirective } from './auth-directive.ts';
import { createContext, type Context } from './context.ts';
import { resolvers } from './resolvers.ts';

const typeDefs = readFileSync(new URL('./schema.graphql', import.meta.url), 'utf8');

/** Adds `extensions.servicesCalled` to every response, e.g. { "hr-db": 4, "payroll": 1 }. */
function servicesCalledPlugin(): Plugin<Context> {
  return {
    onExecute() {
      return {
        onExecuteDone({ args, result, setResult }) {
          if (Symbol.asyncIterator in result) {
            return; // subscriptions / streams: not used in this example
          }
          const { tracker } = args.contextValue;
          setResult({
            ...result,
            extensions: { ...result.extensions, servicesCalled: tracker.summary() },
          });
        },
      };
    },
  };
}

/** The single GraphQL endpoint that sits in front of every service. */
export function createGateway(options: { projectsApiUrl: string; logging?: boolean }) {
  const schema = applyAuthDirective(makeExecutableSchema({ typeDefs, resolvers }));

  return createYoga({
    schema,
    context: ({ request }) =>
      createContext(viewerFromRequest(request), options.projectsApiUrl, {
        // Demo switch: `x-batching: off` shows the N+1 problem. See loaders.ts.
        batching: request.headers.get('x-batching') !== 'off',
      }),
    plugins: [servicesCalledPlugin()],
    logging: options.logging ?? true,
    graphiql: {
      title: 'GraphQL Showcase',
      defaultQuery: '{\n  me { name roles }\n  departments { name headcount }\n}\n',
      headers: JSON.stringify({ Authorization: 'Bearer alice-token' }, null, 2),
    },
  });
}
