import '@/lib/ensure-server';
import RelayRuntime from 'relay-runtime';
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

type GraphQLVariables = Record<string, unknown>;

const getRequest = (
  RelayRuntime as {
    getRequest: (query: GraphQLTaggedNode) => {
      params: {
        name: string;
        text?: string | null;
      };
    };
  }
).getRequest;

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

  return makeRailwayRawGraphQLRequest<TQuery['response'], TQuery['variables']>(
    request.params.name,
    queryText,
    variables,
  );
}

async function makeRailwayRawGraphQLRequest<
  TData,
  TVariables extends GraphQLVariables,
>(
  requestName: string,
  query: string,
  variables: TVariables,
): Promise<TData> {
  if (!env.RAILWAY_API_KEY) {
    throw new Error(
      'Missing Railway API key. Set RAILWAY_API_KEY or RAILWAY_API_TOKEN.',
    );
  }

  const requestId = `${requestName}-${Math.random().toString(36).slice(2, 8)}`;
  const startedAt = Date.now();
  console.info('[railway:gql:start]', {
    requestId,
    requestName,
    variables: truncateForLogs(JSON.stringify(variables)),
  });

  const result = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RAILWAY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!result.ok) {
    const errorBody = truncateForLogs(await result.text());
    console.error('[railway:gql:http-error]', {
      requestId,
      requestName,
      status: result.status,
      durationMs: Date.now() - startedAt,
      body: errorBody,
    });
    throw new Error(
      `Railway GraphQL request failed with status ${result.status}.`,
    );
  }

  const payload = (await result.json()) as GraphQLPayload<TData>;

  if (payload.errors?.length) {
    console.error('[railway:gql:graphql-error]', {
      requestId,
      requestName,
      durationMs: Date.now() - startedAt,
      errors: payload.errors.map((error) => error.message),
    });
    throw new Error(payload.errors.map((error) => error.message).join('; '));
  }

  if (!payload.data) {
    console.error('[railway:gql:no-data]', {
      requestId,
      requestName,
      durationMs: Date.now() - startedAt,
    });
    throw new Error('Railway GraphQL response did not include data.');
  }

  console.info('[railway:gql:success]', {
    requestId,
    requestName,
    durationMs: Date.now() - startedAt,
  });

  return payload.data;
}

function truncateForLogs(value: string, maxLength = 2000) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength)}...<truncated>`;
}
