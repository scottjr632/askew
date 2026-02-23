import { createMiddleware, createStart } from '@tanstack/react-start';
import { timingSafeEqual } from 'node:crypto';
import { env } from '@/server/env';

type BasicAuthCredentials = {
  username: string;
  password: string;
};

const basicAuthMiddleware = createMiddleware({ type: 'request' }).server(
  async ({ request, next }) => {
    const configuredCredentials = resolveConfiguredCredentials();

    if (!configuredCredentials) {
      return next();
    }

    const requestCredentials = resolveRequestCredentials(request);

    if (
      requestCredentials &&
      secureCompare(requestCredentials.username, configuredCredentials.username) &&
      secureCompare(requestCredentials.password, configuredCredentials.password)
    ) {
      return next();
    }

    return new Response('Authentication required', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="askew"',
      },
    });
  },
);

export const startInstance = createStart(() => ({
  requestMiddleware: [basicAuthMiddleware],
}));

function resolveConfiguredCredentials(): BasicAuthCredentials | null {
  const combinedCredentials = env.BASIC_AUTH_CREDENTIALS?.trim();
  if (combinedCredentials) {
    const separatorIndex = combinedCredentials.indexOf(':');
    if (separatorIndex > 0 && separatorIndex < combinedCredentials.length - 1) {
      return {
        username: combinedCredentials.slice(0, separatorIndex),
        password: combinedCredentials.slice(separatorIndex + 1),
      };
    }
  }

  const username = env.BASIC_AUTH_USERNAME?.trim();
  const password = env.BASIC_AUTH_PASSWORD;

  if (username && typeof password === 'string' && password.length > 0) {
    return { username, password };
  }

  return null;
}

function resolveRequestCredentials(request: Request): BasicAuthCredentials | null {
  const authorizationHeader = request.headers.get('authorization');
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, encodedValue] = authorizationHeader.split(' ');
  if (scheme?.toLowerCase() !== 'basic' || !encodedValue) {
    return null;
  }

  let decodedValue = '';

  try {
    decodedValue = Buffer.from(encodedValue, 'base64').toString('utf8');
  } catch {
    return null;
  }

  const separatorIndex = decodedValue.indexOf(':');
  if (separatorIndex <= 0) {
    return null;
  }

  return {
    username: decodedValue.slice(0, separatorIndex),
    password: decodedValue.slice(separatorIndex + 1),
  };
}

function secureCompare(input: string, expected: string): boolean {
  const left = Buffer.from(input);
  const right = Buffer.from(expected);

  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
}
