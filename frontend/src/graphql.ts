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

export async function runQuery<TData = Record<string, unknown>>(
  query: string,
  token: string | null,
): Promise<GraphQLResponse<TData>> {
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query }),
  });
  return (await response.json()) as GraphQLResponse<TData>;
}
