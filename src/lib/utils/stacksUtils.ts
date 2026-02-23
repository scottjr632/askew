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
      startDevCommand: service.devStartDevCommand!,
      installCommand: service.devInstallCommand,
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
    'curl -fsSL https://raw.githubusercontent.com/opencode-ai/opencode/refs/heads/main/install | bash';

  if (devInstallCommand?.trim()) {
    return `${openCodeBootstrap} && ${devInstallCommand}`;
  }

  return openCodeBootstrap;
}

export function composeDevStartCommand(
  _language: string | undefined,
  devStartDevCommand: string | undefined,
) {
  if (devStartDevCommand?.trim()) {
    return devStartDevCommand;
  }

  return 'opencode serve --hostname 0.0.0.0 --port $PORT';
}

function isDevServiceCandidate(service: AskewStackService) {
  if (service.kind !== 'container') {
    return false;
  }

  return Boolean(
    service.devPath ||
    service.devInstallCommand ||
    service.devStartDevCommand ||
    service.language,
  );
}

function normalizeDevAgent(agent: string | undefined) {
  if (!agent?.trim()) {
    return 'opencode';
  }

  return agent.trim().toLowerCase();
}
