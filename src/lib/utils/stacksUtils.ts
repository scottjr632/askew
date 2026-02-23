import type { AskewStackService } from '../../server/askew/stackConfig';
import { isNonEmptyArray } from './isNonEmptyArray';
import { toErrorMessage } from './toErrorMessage';

export function composeStackServiceName(
  logicalServiceName: string,
  stackSuffix: string,
) {
  const baseName = toRailwayNameFragment(logicalServiceName);
  const maxSuffixLength = 24;
  const normalizedSuffix = stackSuffix.slice(0, maxSuffixLength);
  const maxBaseLength = Math.max(1, 60 - normalizedSuffix.length - 1);
  const normalizedBase = baseName.slice(0, maxBaseLength);
  return `${normalizedBase}-${normalizedSuffix}`;
}

export function toRailwayNameFragment(input: string) {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return normalized || 'service';
}

export function normalizeGithubRepoSource(repo: string) {
  const trimmed = repo.trim();
  const shortMatch = trimmed.match(
    /^(?<owner>[A-Za-z0-9_.-]+)\/(?<name>[A-Za-z0-9_.-]+)$/,
  );
  if (shortMatch?.groups) {
    return `${shortMatch.groups.owner}/${shortMatch.groups.name.replace(/\.git$/, '')}`;
  }

  const httpsMatch = trimmed.match(
    /^https?:\/\/github\.com\/(?<owner>[A-Za-z0-9_.-]+)\/(?<name>[A-Za-z0-9_.-]+)(?:\.git)?(?:\/.*)?$/,
  );
  if (httpsMatch?.groups) {
    return `${httpsMatch.groups.owner}/${httpsMatch.groups.name}`;
  }

  const sshMatch = trimmed.match(
    /^git@github\.com:(?<owner>[A-Za-z0-9_.-]+)\/(?<name>[A-Za-z0-9_.-]+)(?:\.git)?$/,
  );
  if (sshMatch?.groups) {
    return `${sshMatch.groups.owner}/${sshMatch.groups.name}`;
  }

  return trimmed;
}

export function pickTemplateServiceIdFromTemplate(
  serializedConfig: unknown,
  preferredTemplateServiceId: string | undefined,
) {
  const serviceIds = getTemplateServiceIds(serializedConfig);
  if (
    preferredTemplateServiceId &&
    serviceIds.includes(preferredTemplateServiceId)
  ) {
    return preferredTemplateServiceId;
  }

  return serviceIds[0];
}

function getTemplateServiceIds(serializedConfig: unknown) {
  if (
    !serializedConfig ||
    typeof serializedConfig !== 'object' ||
    !('services' in serializedConfig)
  ) {
    throw new Error('Railway template is missing serializedConfig.services.');
  }

  const services = serializedConfig.services;
  if (!services || typeof services !== 'object') {
    throw new Error(
      'Railway template services are not in the expected format.',
    );
  }

  const serviceIds = Object.keys(services);
  if (!isNonEmptyArray(serviceIds)) {
    throw new Error('Railway template does not contain any services.');
  }

  return serviceIds;
}

export function buildSingleServiceSerializedTemplateConfig(input: {
  serializedConfig: unknown;
  templateServiceId: string;
  serviceName: string;
}) {
  if (!input.serializedConfig || typeof input.serializedConfig !== 'object') {
    throw new Error('Railway template serialized config is invalid.');
  }

  const rawConfig = input.serializedConfig as Record<string, unknown>;
  const rawServices = rawConfig.services;
  if (!rawServices || typeof rawServices !== 'object') {
    throw new Error('Railway template serialized config is missing services.');
  }

  const selectedService = (rawServices as Record<string, unknown>)[
    input.templateServiceId
  ];
  if (!selectedService || typeof selectedService !== 'object') {
    throw new Error(
      `Template service "${input.templateServiceId}" was not found in template config.`,
    );
  }

  const nextService = {
    ...(selectedService as Record<string, unknown>),
    name: input.serviceName,
  };

  return {
    ...rawConfig,
    services: {
      [input.templateServiceId]: nextService,
    },
  };
}

export function isRailwayTemplateNotFoundError(error: unknown) {
  const message = toErrorMessage(error).toLowerCase();
  return message.includes('template not found');
}

export function isDeploymentNotFoundError(error: unknown) {
  return toErrorMessage(error).toLowerCase().includes('deployment not found');
}

export function getDevServiceOptions(services: AskewStackService[]) {
  return services.filter(isDevServiceCandidate).map((service) => {
    const normalizedAgent = normalizeDevAgent(service.devAgent);
    if (normalizedAgent !== 'opencode') {
      throw new Error(
        `Dev service "${service.name}" uses unsupported dev.agent "${service.devAgent}". Only "opencode" is supported.`,
      );
    }

    return {
      name: service.name,
      startDevCommand: service.devStartDevCommand,
      installCommand: service.devInstallCommand,
      previewPort: service.devPreviewPort,
      agent: 'opencode',
      image: service.image,
      dockerfile: service.dockerfile,
      language: service.language,
    };
  });
}

export function chooseDevServiceName(
  options: Array<{ name: string }>,
  preferredName?: string,
) {
  if (!isNonEmptyArray(options)) {
    throw new Error('No dev services available.');
  }

  if (
    preferredName &&
    options.some((option) => option.name === preferredName)
  ) {
    return preferredName;
  }

  return options[0].name;
}

export function composeDevBuildCommand(
  _language: string | undefined,
  devInstallCommand: string | undefined,
) {
  const openCodeBootstrap =
    'curl -fsSL https://opencode.ai/install | bash -s -- --no-modify-path';

  if (devInstallCommand?.trim()) {
    return `${openCodeBootstrap} && ${devInstallCommand}`;
  }

  return openCodeBootstrap;
}

export function composeDevStartCommand(
  _language: string | undefined,
  devStartDevCommand: string | undefined,
  devPreviewPort?: number,
) {
  const resolveOpenCodeBinaryScript = [
    'OPENCODE_HOME="${HOME:-/root}"',
    'OPENCODE_BIN="$(command -v opencode || true)"',
    'if [ -z "$OPENCODE_BIN" ] && [ -x "$OPENCODE_HOME/.opencode/bin/opencode" ]; then',
    '  OPENCODE_BIN="$OPENCODE_HOME/.opencode/bin/opencode"',
    'fi',
    'if [ -z "$OPENCODE_BIN" ]; then',
    '  if command -v npm >/dev/null 2>&1; then',
    '    npm install -g opencode-ai >/tmp/opencode-install.log 2>&1 || {',
    '      cat /tmp/opencode-install.log >&2',
    '      exit 1',
    '    }',
    '  elif command -v curl >/dev/null 2>&1 && command -v bash >/dev/null 2>&1; then',
    '    curl -fsSL https://opencode.ai/install | bash -s -- --no-modify-path',
    '  else',
    '    echo "opencode is missing and cannot be installed automatically (need npm, or curl+bash)." >&2',
    '    exit 1',
    '  fi',
    '  OPENCODE_BIN="$(command -v opencode || true)"',
    '  if [ -z "$OPENCODE_BIN" ] && [ -x "$OPENCODE_HOME/.opencode/bin/opencode" ]; then',
    '    OPENCODE_BIN="$OPENCODE_HOME/.opencode/bin/opencode"',
    '  fi',
    'fi',
    'if [ -z "$OPENCODE_BIN" ]; then',
    '  echo "opencode binary not found in PATH or $OPENCODE_HOME/.opencode/bin" >&2',
    '  exit 1',
    'fi',
  ].join('\n');
  const openCodeServeCommand =
    '"$OPENCODE_BIN" serve --hostname 0.0.0.0 --port "$PORT"';
  const appStartCommand = devStartDevCommand?.trim();
  if (!appStartCommand) {
    const openCodeOnlyScript = `${resolveOpenCodeBinaryScript}\nexec ${openCodeServeCommand}`;
    return `sh -lc '${escapeForSingleQuotes(openCodeOnlyScript)}'`;
  }

  const previewPort = devPreviewPort ?? 3000;
  const escapedAppStartCommand = escapeForSingleQuotes(appStartCommand);
  const dualProcessScript = [
    'set -u',
    resolveOpenCodeBinaryScript,
    'opencode_pid=""',
    'app_pid=""',
    'cleanup() {',
    '  if [ -n "$opencode_pid" ]; then',
    '    kill "$opencode_pid" 2>/dev/null || true',
    '  fi',
    '  if [ -n "$app_pid" ]; then',
    '    kill "$app_pid" 2>/dev/null || true',
    '  fi',
    '  wait "$opencode_pid" "$app_pid" 2>/dev/null || true',
    '}',
    'trap cleanup INT TERM EXIT',
    `${openCodeServeCommand} &`,
    'opencode_pid=$!',
    `PORT=${previewPort} sh -lc '${escapedAppStartCommand}' &`,
    'app_pid=$!',
    'exit_code=0',
    'while kill -0 "$opencode_pid" 2>/dev/null && kill -0 "$app_pid" 2>/dev/null; do',
    '  sleep 1',
    'done',
    'if ! kill -0 "$opencode_pid" 2>/dev/null; then',
    '  wait "$opencode_pid" || exit_code=$?',
    'else',
    '  wait "$app_pid" || exit_code=$?',
    'fi',
    'exit "$exit_code"',
  ].join('\n');
  return `sh -lc '${escapeForSingleQuotes(dualProcessScript)}'`;
}

function isDevServiceCandidate(service: AskewStackService) {
  if (service.kind !== 'container') {
    return false;
  }

  return Boolean(
    service.devPath ||
    service.devInstallCommand ||
    service.devStartDevCommand ||
    service.devPreviewPort !== undefined ||
    service.language,
  );
}

function normalizeDevAgent(agent: string | undefined) {
  if (!agent?.trim()) {
    return 'opencode';
  }

  return agent.trim().toLowerCase();
}

function escapeForSingleQuotes(input: string) {
  return input.replaceAll("'", `'"'"'`);
}
