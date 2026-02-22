import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';
import RelayRuntime from 'relay-runtime';
import { z } from 'zod';
import { db } from '../db';
import { projectsTable } from '../db/schema';
import { makeRailwayGraphQLRequest } from '../railway/railwayGraphql';
import type { projectsCreateRailwayProjectMutation } from './__generated__/projectsCreateRailwayProjectMutation.graphql';
import type { projectsRailwayWorkspaceQuery } from './__generated__/projectsRailwayWorkspaceQuery.graphql';

// relay uses cjs so we need to import like this
const { graphql } = RelayRuntime;

const githubRepoSchema = z.string().trim().min(1).max(255);
const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(255),
  githubRepo: githubRepoSchema,
});

const inspectGitHubRepoSchema = z.object({
  githubRepo: githubRepoSchema,
});
const getProjectByIdSchema = z.object({
  id: z.number().int().positive(),
});
const createRailwayProjectSchema = z.object({
  id: z.number().int().positive(),
});

export const getProjects = createServerFn({ method: 'GET' }).handler(
  async () => {
    const projects = db.query.projectsTable.findMany({
      orderBy: (table, { desc }) => [desc(table.id)],
    });
    return projects;
  },
);

export const getProjectById = createServerFn({ method: 'GET' })
  .inputValidator((data: unknown) => getProjectByIdSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, data.id),
    });

    return project ?? null;
  });

export const inspectGitHubRepo = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => inspectGitHubRepoSchema.parse(data))
  .handler(async ({ data }) => {
    return inspectGitHubRepoConfig(data.githubRepo);
  });

export const createProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => createProjectSchema.parse(data))
  .handler(async ({ data }) => {
    const inspection = await inspectGitHubRepoConfig(data.githubRepo);

    const existingProject = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.githubRepo, inspection.normalizedRepo),
    });

    if (existingProject) {
      throw new Error(
        `A project for ${inspection.normalizedRepo} already exists.`,
      );
    }

    const [project] = await db
      .insert(projectsTable)
      .values({
        name: data.name.trim(),
        githubRepo: inspection.normalizedRepo,
      })
      .returning();

    return project;
  });

export const createRailwayProjectForProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => createRailwayProjectSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, data.id),
    });

    if (!project) {
      throw new Error(`Project ${data.id} was not found.`);
    }

    if (project.railwayProjectID) {
      return project;
    }

    const railwayProjectID = await createEmptyRailwayProject(project.name);

    const [updatedProject] = await db
      .update(projectsTable)
      .set({ railwayProjectID })
      .where(eq(projectsTable.id, project.id))
      .returning();

    return updatedProject;
  });

interface GitHubRepoMeta {
  default_branch?: string;
}

interface ParsedGitHubRepo {
  owner: string;
  repo: string;
  normalizedRepo: string;
  suggestedName: string;
}

interface ParsedAskewConfig {
  stackName: string;
  devService: string;
  agent: string | undefined;
}

interface AskewStackConfigFile {
  branch: string;
  contents: string;
}

async function inspectGitHubRepoConfig(githubRepoInput: string) {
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
    configBranch: config.branch,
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
  let hasDevServerSection = false;
  let currentService: Record<string, string | undefined> | undefined;
  const services: Array<Record<string, string | undefined>> = [];

  const lines = source.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = stripTomlComments(line).trim();

    if (!trimmed) {
      continue;
    }

    const arraySectionMatch = trimmed.match(/^\[\[([A-Za-z0-9_.-]+)\]\]$/);
    if (arraySectionMatch) {
      if (section === 'services' && currentService) {
        services.push(currentService);
      }

      section = arraySectionMatch[1];
      currentService = section === 'services' ? {} : undefined;
      continue;
    }

    const sectionMatch = trimmed.match(/^\[([A-Za-z0-9_.-]+)\]$/);
    if (sectionMatch) {
      if (section === 'services' && currentService) {
        services.push(currentService);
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

    if (section === 'services' && currentService) {
      currentService[key] = parsedValue;
    }
  }

  if (section === 'services' && currentService) {
    services.push(currentService);
  }

  if (!devService) {
    const configuredDevService = services.find(
      (service) => service.kind === 'dev_server',
    );

    if (configuredDevService) {
      devService =
        configuredDevService.service ??
        configuredDevService.service_name ??
        configuredDevService.name ??
        configuredDevService.service_key ??
        configuredDevService.key ??
        'dev_server';
    }
  }

  if (!devService && hasDevServerSection) {
    devService = 'dev_server';
  }

  const devRuntimeServices = services.filter((service) =>
    Boolean(
      service['dev.path'] ||
      service.dev_path ||
      service['dev.install_command'] ||
      service.dev_install_command ||
      service['dev.start_dev_command'] ||
      service.dev_start_dev_command ||
      service['dev.agent'] ||
      service.dev_agent ||
      service.language ||
      service['dev.language'] ||
      service.dev_language,
    ),
  );

  if (!devService && devRuntimeServices.length) {
    devService = resolveServiceName(devRuntimeServices[0], 0, 'container');
  }

  if (!agent && devService) {
    const matchingService = services.find((service, index) => {
      const serviceName = resolveServiceName(
        service,
        index,
        normalizeServiceKind(service.kind),
      );
      return serviceName === devService;
    });

    if (matchingService) {
      const parsedAgent =
        matchingService['dev.agent'] ??
        matchingService.dev_agent ??
        matchingService.agent;
      if (parsedAgent && parsedAgent.trim().toLowerCase() !== 'opencode') {
        throw new Error(
          `Service "${devService}" has unsupported dev.agent "${parsedAgent}". Only "opencode" is supported.`,
        );
      }
      agent = parsedAgent ? 'opencode' : undefined;
    }
  }

  if (!stackName) {
    throw new Error(
      'askew.stack.toml is missing a stack name (expected top-level `name = "..."`).',
    );
  }

  if (!devService) {
    throw new Error(
      'askew.stack.toml is missing a dev service definition. Add dev.* runtime metadata to a service in [[services]].',
    );
  }

  return {
    stackName,
    devService,
    agent,
  };
}

function normalizeServiceKind(input: string | undefined) {
  if (!input) {
    return 'container';
  }

  if (input === 'container' || input === 'managed' || input === 'dev_server') {
    return input;
  }

  return 'container';
}

function resolveServiceName(
  service: Record<string, string | undefined>,
  index: number,
  kind: string,
) {
  return (
    service.service ??
    service.service_name ??
    service.name ??
    service.service_key ??
    service.key ??
    `${kind}-${index + 1}`
  );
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

async function createEmptyRailwayProject(projectName: string) {
  const workspaceId = await getRailwayWorkspaceId();
  const data =
    await makeRailwayGraphQLRequest<projectsCreateRailwayProjectMutation>(
      graphql`
        mutation projectsCreateRailwayProjectMutation(
          $input: ProjectCreateInput!
        ) {
          projectCreate(input: $input) {
            id
          }
        }
      `,
      {
        input: {
          name: projectName,
          workspaceId,
        },
      },
    );

  if (!data.projectCreate.id) {
    throw new Error('Railway project creation did not return an ID.');
  }

  return data.projectCreate.id;
}

async function getRailwayWorkspaceId() {
  const data = await makeRailwayGraphQLRequest<projectsRailwayWorkspaceQuery>(
    graphql`
      query projectsRailwayWorkspaceQuery {
        me {
          workspaces {
            id
          }
        }
      }
    `,
    {},
  );

  const workspaceId = data.me.workspaces[0]?.id;
  if (!workspaceId) {
    throw new Error(
      'No Railway workspace available for this API key. Check token permissions.',
    );
  }

  return workspaceId;
}
