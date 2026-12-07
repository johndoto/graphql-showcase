/**
 * The whole GraphQL client. No SDK needed: it is one POST to one URL with the
 * query as text. Libraries like Apollo or urql add caching on top, but this is
 * all that goes over the wire.
 */

export interface GraphQLError {
  message: string;
  path?: (string | number)[];
  extensions?: { code?: string; requires?: string[] };
}

export interface GraphQLResponse<TData = Record<string, unknown>> {
  data?: TData | null;
  errors?: GraphQLError[];
  extensions?: { servicesCalled?: Record<string, number> };
}

export interface RequestOptions {
  token: string | null;
  /** Demo only: `false` asks the server to skip DataLoader batching, exposing N+1. */
  batching: boolean;
}

export async function runQuery<TData = Record<string, unknown>>(
  query: string,
  { token, batching }: RequestOptions,
): Promise<GraphQLResponse<TData>> {
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(batching ? {} : { 'x-batching': 'off' }),
    },
    body: JSON.stringify({ query }),
  });
  return (await response.json()) as GraphQLResponse<TData>;
}
