import '@/lib/ensure-server';
import { isNonEmptyArray } from '@/lib/utils/isNonEmptyArray';
import { isNonEmptyString } from '@/lib/utils/isNonEmptyString';
import { parseTomlScalar, stripTomlComments } from '@/lib/utils/toml';
import { truncateForLogs } from '@/lib/utils/truncateForLogs';

export type AskewStackServiceKind = 'container' | 'managed' | 'dev_server';

export interface AskewStackService {
  kind: AskewStackServiceKind;
  name: string;
  image?: string;
  dockerfile?: string;
  rootDirectory?: string;
  templateId?: string;
  templateServiceId?: string;
  language?: string;
  devPath?: string;
  devInstallCommand?: string;
  devStartDevCommand?: string;
  devPreviewPort?: number;
  devAgent?: string;
}

export interface AskewStackRelationship {
  sourceService: string;
  targetEnvVar: string;
  referenceService: string;
  referenceVariable: string;
}

export interface AskewRepoStackInspection {
  normalizedRepo: string;
  suggestedName: string;
  stackName: string;
  devService: string;
  agent?: string;
  devServerImage?: string;
  devServerDockerfile?: string;
  configBranch: string;
  services: AskewStackService[];
  relationships: AskewStackRelationship[];
}

interface GitHubRepoMeta {
  default_branch?: string;
}

interface ParsedGitHubRepo {
  owner: string;
  repo: string;
  normalizedRepo: string;
  suggestedName: string;
}

interface AskewStackConfigFile {
  branch: string;
  contents: string;
}

interface ParsedAskewConfig {
  stackName: string;
  devService: string;
  agent?: string;
  devServerImage?: string;
  devServerDockerfile?: string;
  services: AskewStackService[];
  relationships: AskewStackRelationship[];
}

export async function inspectGitHubRepoForAskewStack(
  githubRepoInput: string,
): Promise<AskewRepoStackInspection> {
  const parsedRepo = parseGitHubRepo(githubRepoInput);
  const defaultBranch = await getDefaultBranch(parsedRepo);
  const config = await getAskewStackConfig(parsedRepo, defaultBranch);
  const parsedConfig = parseAskewConfig(config.contents);

  return {
    normalizedRepo: parsedRepo.normalizedRepo,
    suggestedName: parsedRepo.suggestedName,
    stackName: parsedConfig.stackName,
    devService: parsedConfig.devService,
    agent: parsedConfig.agent,
    devServerImage: parsedConfig.devServerImage,
    devServerDockerfile: parsedConfig.devServerDockerfile,
    configBranch: config.branch,
    services: parsedConfig.services,
    relationships: parsedConfig.relationships,
  };
}

function parseGitHubRepo(githubRepoInput: string): ParsedGitHubRepo {
  const input = githubRepoInput.trim();

  const sshMatch = input.match(
    /^git@github\.com:(?<owner>[A-Za-z0-9_.-]+)\/(?<repo>[A-Za-z0-9_.-]+)(?:\.git)?$/,
  );
  if (sshMatch?.groups) {
    const { owner, repo } = sshMatch.groups;
    return {
      owner,
      repo,
      normalizedRepo: `${owner}/${repo}`,
      suggestedName: repo,
    };
  }

  const urlMatch = input.match(
    /^https?:\/\/github\.com\/(?<owner>[A-Za-z0-9_.-]+)\/(?<repo>[A-Za-z0-9_.-]+)(?:\.git)?(?:\/.*)?$/,
  );
  if (urlMatch?.groups) {
    const { owner, repo } = urlMatch.groups;
    return {
      owner,
      repo,
      normalizedRepo: `${owner}/${repo}`,
      suggestedName: repo,
    };
  }

  const shortMatch = input.match(
    /^(?<owner>[A-Za-z0-9_.-]+)\/(?<repo>[A-Za-z0-9_.-]+)$/,
  );
  if (shortMatch?.groups) {
    const { owner, repo } = shortMatch.groups;
    return {
      owner,
      repo,
      normalizedRepo: `${owner}/${repo}`,
      suggestedName: repo,
    };
  }

  throw new Error('Use a GitHub repo like "owner/repo" or a github.com URL.');
}

async function getDefaultBranch(parsedRepo: ParsedGitHubRepo) {
  const traceId = `gh-${Math.random().toString(36).slice(2, 8)}`;
  console.info('[github:request:start]', {
    traceId,
    operation: 'getDefaultBranch',
    repo: parsedRepo.normalizedRepo,
    url: `https://api.github.com/repos/${parsedRepo.owner}/${parsedRepo.repo}`,
  });
  const response = await fetch(
    `https://api.github.com/repos/${parsedRepo.owner}/${parsedRepo.repo}`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'askew',
      },
    },
  );
  logGitHubResponse(traceId, 'getDefaultBranch', response, {
    repo: parsedRepo.normalizedRepo,
  });

  if (response.status === 404) {
    throw new Error(
      `Repository "${parsedRepo.normalizedRepo}" was not found or is private.`,
    );
  }

  if (!response.ok) {
    const body = truncateForLogs(await response.text());
    console.error('[github:request:body]', {
      traceId,
      operation: 'getDefaultBranch',
      body,
    });
    throw new Error(
      `Failed to inspect "${parsedRepo.normalizedRepo}" (status ${response.status}).`,
    );
  }

  const payload = (await response.json()) as GitHubRepoMeta;
  return payload.default_branch ?? 'main';
}

async function getAskewStackConfig(
  parsedRepo: ParsedGitHubRepo,
  defaultBranch: string,
): Promise<AskewStackConfigFile> {
  const traceId = `gh-${Math.random().toString(36).slice(2, 8)}`;
  const branches = [...new Set([defaultBranch, 'main', 'master'])];

  for (const branch of branches) {
    const url = `https://raw.githubusercontent.com/${parsedRepo.owner}/${parsedRepo.repo}/${branch}/askew.stack.toml`;
    console.info('[github:request:start]', {
      traceId,
      operation: 'getAskewStackConfig',
      repo: parsedRepo.normalizedRepo,
      branch,
      url,
    });
    const response = await fetch(url, {
      headers: {
        Accept: 'text/plain',
        'User-Agent': 'askew',
      },
    });
    logGitHubResponse(traceId, 'getAskewStackConfig', response, {
      repo: parsedRepo.normalizedRepo,
      branch,
    });

    if (response.status === 404) {
      continue;
    }

    if (!response.ok) {
      const body = truncateForLogs(await response.text());
      console.error('[github:request:body]', {
        traceId,
        operation: 'getAskewStackConfig',
        branch,
        body,
      });
      throw new Error(
        `Failed to load askew.stack.toml from "${parsedRepo.normalizedRepo}" on "${branch}" (status ${response.status}).`,
      );
    }

    return {
      branch,
      contents: await response.text(),
    };
  }

  throw new Error(
    `No askew.stack.toml found in "${parsedRepo.normalizedRepo}" on branches ${branches.join(', ')}.`,
  );
}

function logGitHubResponse(
  traceId: string,
  operation: string,
  response: Response,
  extra: Record<string, unknown>,
) {
  console.info('[github:request:response]', {
    traceId,
    operation,
    status: response.status,
    statusText: response.statusText,
    rateLimitRemaining: response.headers.get('x-ratelimit-remaining'),
    rateLimitReset: response.headers.get('x-ratelimit-reset'),
    rateLimitUsed: response.headers.get('x-ratelimit-used'),
    githubRequestId: response.headers.get('x-github-request-id'),
    ...extra,
  });
}

function parseAskewConfig(source: string): ParsedAskewConfig {
  let section = 'root';
  let stackName: string | undefined;
  let devService: string | undefined;
  let agent: string | undefined;
  let devServerImage: string | undefined;
  let devServerDockerfile: string | undefined;
  let hasDevServerSection = false;
  let currentService: Record<string, string | undefined> | undefined;
  const serviceConfigMaps: Array<Record<string, string | undefined>> = [];
  const sectionRelationships: AskewStackRelationship[] = [];

  const lines = source.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = stripTomlComments(line).trim();

    if (!isNonEmptyString(trimmed)) {
      continue;
    }

    const arraySectionMatch = trimmed.match(/^\[\[([A-Za-z0-9_.-]+)\]\]$/);
    if (arraySectionMatch) {
      if (section === 'services' && currentService) {
        serviceConfigMaps.push(currentService);
      }

      section = arraySectionMatch[1];
      currentService = section === 'services' ? {} : undefined;
      continue;
    }

    const sectionMatch = trimmed.match(/^\[([A-Za-z0-9_.-]+)\]$/);
    if (sectionMatch) {
      if (section === 'services' && currentService) {
        serviceConfigMaps.push(currentService);
      }

      section = sectionMatch[1];
      currentService = undefined;

      if (section === 'dev_server') {
        hasDevServerSection = true;
      }
      continue;
    }

    const keyValueMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\s*=\s*(.+)$/);
    if (!keyValueMatch) {
      continue;
    }

    const [, key, rawValue] = keyValueMatch;
    const parsedValue = parseTomlScalar(rawValue);

    if (typeof parsedValue !== 'string') {
      continue;
    }

    if (section === 'root' && key === 'name' && !isNonEmptyString(stackName)) {
      stackName = parsedValue;
    }

    if (section === 'stack' && key === 'name' && !isNonEmptyString(stackName)) {
      stackName = parsedValue;
    }

    if (
      section === 'dev_server' &&
      ['service', 'service_name', 'name', 'service_key'].includes(key) &&
      !isNonEmptyString(devService)
    ) {
      devService = parsedValue;
      hasDevServerSection = true;
    }

    if (
      section === 'dev_server' &&
      key === 'agent' &&
      !isNonEmptyString(agent)
    ) {
      agent = parsedValue;
    }

    if (
      section === 'dev_server' &&
      key === 'image' &&
      !isNonEmptyString(devServerImage)
    ) {
      devServerImage = parsedValue;
    }

    if (
      section === 'dev_server' &&
      (key === 'dockerfile' || key === 'dockerfile_path') &&
      !isNonEmptyString(devServerDockerfile)
    ) {
      devServerDockerfile = parsedValue;
    }

    if (section === 'services' && currentService) {
      currentService[key] = parsedValue;
    }

    if (section.startsWith('relationships.')) {
      const sourceService = section.slice('relationships.'.length).trim();
      if (!isNonEmptyString(sourceService)) {
        throw new Error(
          'askew.stack.toml has an invalid relationships section. Expected [relationships.<service>].',
        );
      }

      const relationship = parseRelationshipReference(
        sourceService,
        key,
        parsedValue,
      );
      sectionRelationships.push(relationship);
    }
  }

  if (section === 'services' && currentService) {
    serviceConfigMaps.push(currentService);
  }

  const mappedServices = serviceConfigMaps.map((service, index) =>
    mapServiceDefinition(service, index),
  );
  const services = mappedServices.map((mapped) => mapped.service);
  const inlineRelationships = mappedServices.flatMap(
    (mapped) => mapped.relationships,
  );

  if (!isNonEmptyString(devService)) {
    const configuredDevService = services.find(
      (service) => service.kind === 'dev_server',
    );

    if (configuredDevService) {
      devService = configuredDevService.name;
    }
  }

  if (!isNonEmptyString(devService) && hasDevServerSection) {
    devService = 'dev_server';
  }

  const devRuntimeServices = services.filter(hasDevRuntimeMetadata);
  if (!isNonEmptyString(devService) && isNonEmptyArray(devRuntimeServices)) {
    devService = devRuntimeServices[0].name;
  }

  if (!isNonEmptyString(agent) && isNonEmptyString(devService)) {
    const matchingService = services.find(
      (service) => service.name === devService,
    );
    if (matchingService?.devAgent) {
      agent = matchingService.devAgent;
    }
  }

  if (
    !isNonEmptyString(devServerImage) &&
    !isNonEmptyString(devServerDockerfile) &&
    isNonEmptyString(devService)
  ) {
    const matchingService = services.find(
      (service) => service.name === devService && service.kind === 'container',
    );
    if (matchingService) {
      devServerImage = matchingService.image;
      devServerDockerfile = matchingService.dockerfile;
    }
  }

  if (!isNonEmptyString(stackName)) {
    throw new Error(
      'askew.stack.toml is missing a stack name (expected top-level `name = "..."`).',
    );
  }

  if (!isNonEmptyString(devService)) {
    throw new Error(
      'askew.stack.toml is missing a dev service definition. Add dev.* runtime metadata to a service in [[services]].',
    );
  }

  return {
    stackName,
    devService,
    agent,
    devServerImage,
    devServerDockerfile,
    services,
    relationships: [...sectionRelationships, ...inlineRelationships],
  };
}

function parseRelationshipReference(
  sourceService: string,
  targetEnvVar: string,
  rawReference: string,
): AskewStackRelationship {
  const trimmedTarget = targetEnvVar.trim();
  const trimmedReference = rawReference.trim();

  if (!isNonEmptyString(trimmedTarget)) {
    throw new Error(
      `Relationship for service "${sourceService}" is missing a target variable name.`,
    );
  }

  if (!isNonEmptyString(trimmedReference)) {
    throw new Error(
      `Relationship "${sourceService}.${trimmedTarget}" is missing a reference service.`,
    );
  }

  const separatorIndex = trimmedReference.indexOf('.');
  const referenceService =
    separatorIndex === -1
      ? trimmedReference
      : trimmedReference.slice(0, separatorIndex);
  const referenceVariable =
    separatorIndex === -1
      ? 'RAILWAY_PRIVATE_DOMAIN'
      : trimmedReference.slice(separatorIndex + 1);

  if (!referenceService.match(/^[A-Za-z0-9_.-]+$/)) {
    throw new Error(
      `Relationship "${sourceService}.${trimmedTarget}" must reference "<service>" or "<service>.<VARIABLE>".`,
    );
  }

  if (!referenceVariable.match(/^[A-Za-z0-9_]+$/)) {
    throw new Error(
      `Relationship "${sourceService}.${trimmedTarget}" has an invalid reference variable.`,
    );
  }

  return {
    sourceService,
    targetEnvVar: trimmedTarget,
    referenceService,
    referenceVariable,
  };
}

function mapServiceDefinition(
  service: Record<string, string | undefined>,
  index: number,
): { service: AskewStackService; relationships: AskewStackRelationship[] } {
  const kind = normalizeServiceKind(service.kind);
  const serviceName =
    service.service ??
    service.service_name ??
    service.name ??
    service.service_key ??
    service.key ??
    `${kind}-${index + 1}`;

  if (kind === 'managed') {
    const templateId = service.template_id ?? service.templateId;
    if (!templateId) {
      throw new Error(
        `Service "${serviceName}" is kind="managed" but missing template_id.`,
      );
    }
    const templateServiceId =
      service.template_service_id ?? service.templateServiceId ?? templateId;

    return {
      service: {
        kind,
        name: serviceName,
        templateId,
        templateServiceId,
      },
      relationships: parseInlineServiceRelationships(serviceName, service),
    };
  }

  return {
    service: buildContainerServiceDefinition(serviceName, service, kind),
    relationships: parseInlineServiceRelationships(serviceName, service),
  };
}

function buildContainerServiceDefinition(
  serviceName: string,
  service: Record<string, string | undefined>,
  kind: AskewStackServiceKind,
): AskewStackService {
  const dockerfile = service.dockerfile ?? service.dockerfile_path;
  const configuredRootDirectory =
    service.root_directory ??
    service.rootDirectory ??
    service.build_context ??
    service.buildContext ??
    service.context;
  const rootDirectory = normalizeRootDirectory(
    configuredRootDirectory ?? inferRootDirectoryFromDockerfile(dockerfile),
  );

  const devStartDevCommand =
    service['dev.start_dev_command'] ??
    service.dev_start_dev_command ??
    service.start_dev_command;
  const configuredDevPreviewPort =
    service['dev.preview_port'] ?? service.dev_preview_port;
  const devPreviewPort = parseDevPreviewPort(
    serviceName,
    configuredDevPreviewPort,
  );

  if (!isNonEmptyString(devStartDevCommand) && devPreviewPort !== undefined) {
    throw new Error(
      `Service "${serviceName}" defines dev.preview_port but is missing dev.start_dev_command.`,
    );
  }

  return {
    kind,
    name: serviceName,
    image: service.image,
    dockerfile,
    rootDirectory,
    language:
      service.language ?? service['dev.language'] ?? service.dev_language,
    devPath: service['dev.path'] ?? service.dev_path ?? service.path,
    devInstallCommand:
      service['dev.install_command'] ??
      service.dev_install_command ??
      service.install_command,
    devStartDevCommand,
    devPreviewPort: isNonEmptyString(devStartDevCommand)
      ? (devPreviewPort ?? 3000)
      : undefined,
    devAgent: normalizeDevAgent(
      serviceName,
      service['dev.agent'] ?? service.dev_agent ?? service.agent,
    ),
  };
}

function hasDevRuntimeMetadata(service: AskewStackService) {
  return Boolean(
    service.devPath ||
    service.devInstallCommand ||
    service.devStartDevCommand ||
    service.devAgent ||
    service.language,
  );
}

function normalizeDevAgent(serviceName: string, agent: string | undefined) {
  if (!isNonEmptyString(agent)) {
    return undefined;
  }

  const normalized = agent.trim().toLowerCase();
  if (normalized !== 'opencode') {
    throw new Error(
      `Service "${serviceName}" has unsupported dev.agent "${agent}". Only "opencode" is supported.`,
    );
  }

  return 'opencode';
}

function inferRootDirectoryFromDockerfile(dockerfile: string | undefined) {
  if (!isNonEmptyString(dockerfile)) {
    return undefined;
  }

  const normalized = dockerfile.replace(/\\/g, '/').trim();
  const separatorIndex = normalized.lastIndexOf('/');
  if (separatorIndex <= 0) {
    return undefined;
  }

  return normalized.slice(0, separatorIndex);
}

function normalizeRootDirectory(rootDirectory: string | undefined) {
  if (!isNonEmptyString(rootDirectory)) {
    return undefined;
  }

  const normalized = rootDirectory
    .replace(/\\/g, '/')
    .trim()
    .replace(/^\.\/+/, '')
    .replace(/\/+$/, '');
  if (!isNonEmptyString(normalized) || normalized === '.') {
    return undefined;
  }

  return normalized;
}

function parseInlineServiceRelationships(
  sourceService: string,
  service: Record<string, string | undefined>,
) {
  const relationships: AskewStackRelationship[] = [];

  for (const [key, value] of Object.entries(service)) {
    if (!isNonEmptyString(value)) {
      continue;
    }

    let targetEnvVar: string | undefined;

    if (key.startsWith('relationship.')) {
      targetEnvVar = key.slice('relationship.'.length);
    } else if (key.startsWith('relationships.')) {
      targetEnvVar = key.slice('relationships.'.length);
    }

    if (!isNonEmptyString(targetEnvVar)) {
      continue;
    }

    relationships.push(
      parseRelationshipReference(sourceService, targetEnvVar, value),
    );
  }

  return relationships;
}

function parseDevPreviewPort(
  serviceName: string,
  input: string | undefined,
): number | undefined {
  if (!isNonEmptyString(input)) {
    return undefined;
  }

  const normalized = input.trim();
  if (!/^\d+$/.test(normalized)) {
    throw new Error(
      `Service "${serviceName}" has invalid dev.preview_port "${input}". Use an integer between 1 and 65535.`,
    );
  }

  const port = Number.parseInt(normalized, 10);
  if (port < 1 || port > 65535) {
    throw new Error(
      `Service "${serviceName}" has invalid dev.preview_port "${input}". Use an integer between 1 and 65535.`,
    );
  }

  return port;
}

function normalizeServiceKind(
  input: string | undefined,
): AskewStackServiceKind {
  if (!isNonEmptyString(input)) {
    return 'container';
  }

  if (input === 'container' || input === 'managed' || input === 'dev_server') {
    return input;
  }

  throw new Error(`Unknown service kind "${input}" in askew.stack.toml.`);
}
