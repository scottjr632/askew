import '@/lib/ensure-server';

export type AskewStackServiceKind = 'container' | 'managed' | 'dev_server';

export interface AskewStackService {
  kind: AskewStackServiceKind;
  name: string;
  image?: string;
  templateId?: string;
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
  const response = await fetch(
    `https://api.github.com/repos/${parsedRepo.owner}/${parsedRepo.repo}`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'askew',
      },
    },
  );

  if (response.status === 404) {
    throw new Error(
      `Repository "${parsedRepo.normalizedRepo}" was not found or is private.`,
    );
  }

  if (!response.ok) {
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
  const branches = [...new Set([defaultBranch, 'main', 'master'])];

  for (const branch of branches) {
    const response = await fetch(
      `https://raw.githubusercontent.com/${parsedRepo.owner}/${parsedRepo.repo}/${branch}/askew.stack.toml`,
      {
        headers: {
          Accept: 'text/plain',
          'User-Agent': 'askew',
        },
      },
    );

    if (response.status === 404) {
      continue;
    }

    if (!response.ok) {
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

function parseAskewConfig(source: string): ParsedAskewConfig {
  let section = 'root';
  let stackName: string | undefined;
  let devService: string | undefined;
  let agent: string | undefined;
  let devServerImage: string | undefined;
  let hasDevServerSection = false;
  let currentService: Record<string, string | undefined> | undefined;
  const serviceConfigMaps: Array<Record<string, string | undefined>> = [];
  const relationships: AskewStackRelationship[] = [];

  const lines = source.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = stripTomlComments(line).trim();

    if (!trimmed) {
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

    const keyValueMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/);
    if (!keyValueMatch) {
      continue;
    }

    const [, key, rawValue] = keyValueMatch;
    const parsedValue = parseTomlScalar(rawValue);

    if (typeof parsedValue !== 'string') {
      continue;
    }

    if (section === 'root' && key === 'name' && !stackName) {
      stackName = parsedValue;
    }

    if (section === 'stack' && key === 'name' && !stackName) {
      stackName = parsedValue;
    }

    if (
      section === 'dev_server' &&
      ['service', 'service_name', 'name', 'service_key'].includes(key) &&
      !devService
    ) {
      devService = parsedValue;
      hasDevServerSection = true;
    }

    if (section === 'dev_server' && key === 'agent' && !agent) {
      agent = parsedValue;
    }

    if (section === 'dev_server' && key === 'image' && !devServerImage) {
      devServerImage = parsedValue;
    }

    if (section === 'services' && currentService) {
      currentService[key] = parsedValue;
    }

    if (section.startsWith('relationships.')) {
      const sourceService = section.slice('relationships.'.length).trim();
      if (!sourceService) {
        throw new Error(
          'askew.stack.toml has an invalid relationships section. Expected [relationships.<service>].',
        );
      }

      const relationship = parseRelationshipReference(
        sourceService,
        key,
        parsedValue,
      );
      relationships.push(relationship);
    }
  }

  if (section === 'services' && currentService) {
    serviceConfigMaps.push(currentService);
  }

  const services = serviceConfigMaps.map((service, index) =>
    mapServiceDefinition(service, index),
  );

  if (!devService) {
    const configuredDevService = services.find(
      (service) => service.kind === 'dev_server',
    );

    if (configuredDevService) {
      devService = configuredDevService.name;
    }
  }

  if (!devService && hasDevServerSection) {
    devService = 'dev_server';
  }

  if (!stackName) {
    throw new Error(
      'askew.stack.toml is missing a stack name (expected top-level `name = "..."`).',
    );
  }

  if (!devService) {
    throw new Error(
      'askew.stack.toml is missing a dev service definition in `[dev_server]`.',
    );
  }

  return {
    stackName,
    devService,
    agent,
    devServerImage,
    services,
    relationships,
  };
}

function parseRelationshipReference(
  sourceService: string,
  targetEnvVar: string,
  rawReference: string,
): AskewStackRelationship {
  const trimmedTarget = targetEnvVar.trim();
  const trimmedReference = rawReference.trim();

  if (!trimmedTarget) {
    throw new Error(
      `Relationship for service "${sourceService}" is missing a target variable name.`,
    );
  }

  if (!trimmedReference) {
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
): AskewStackService {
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

    return {
      kind,
      name: serviceName,
      templateId,
    };
  }

  return {
    kind,
    name: serviceName,
    image: service.image,
  };
}

function normalizeServiceKind(
  input: string | undefined,
): AskewStackServiceKind {
  if (!input) {
    return 'container';
  }

  if (input === 'container' || input === 'managed' || input === 'dev_server') {
    return input;
  }

  throw new Error(`Unknown service kind "${input}" in askew.stack.toml.`);
}

function parseTomlScalar(rawValue: string) {
  const value = rawValue.trim();

  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }

  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return value;
}

function stripTomlComments(line: string) {
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let escaped = false;
  let result = '';

  for (const char of line) {
    if (char === '#' && !inSingleQuote && !inDoubleQuote) {
      break;
    }

    result += char;

    if (char === "'" && !inDoubleQuote && !escaped) {
      inSingleQuote = !inSingleQuote;
    } else if (char === '"' && !inSingleQuote && !escaped) {
      inDoubleQuote = !inDoubleQuote;
    }

    if (char === '\\' && inDoubleQuote && !escaped) {
      escaped = true;
      continue;
    }

    escaped = false;
  }

  return result;
}
