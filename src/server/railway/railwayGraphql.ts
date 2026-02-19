import '@/lib/ensure-server';
import { getRequest } from 'relay-runtime';
import type { GraphQLTaggedNode, OperationType } from 'relay-runtime';
import { env } from '../env';

const ENDPOINT = 'https://backboard.railway.com/graphql/v2';

interface GraphQLError {
  readonly message: string;
}

interface GraphQLPayload<TData> {
  readonly data?: TData | null;
  readonly errors?: readonly GraphQLError[];
}

export async function makeRailwayGraphQLRequest<TQuery extends OperationType>(
  query: GraphQLTaggedNode,
  variables: TQuery['variables'],
): Promise<TQuery['response']> {
  const request = getRequest(query);
  const queryText = request.params.text;

  if (!queryText) {
    throw new Error(
      `Relay request "${request.params.name}" is missing query text and cannot be sent.`,
    );
  }

  const result = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RAILWAY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: queryText, variables }),
  });

  if (!result.ok) {
    throw new Error(
      `Railway GraphQL request failed with status ${result.status}.`,
    );
  }

  const payload = (await result.json()) as GraphQLPayload<TQuery['response']>;

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join('; '));
  }

  if (!payload.data) {
    throw new Error('Railway GraphQL response did not include data.');
  }

  return payload.data;
}
