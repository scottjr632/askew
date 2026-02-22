import { and, eq } from 'drizzle-orm';
import { createServerFn } from '@tanstack/react-start';
import RelayRuntime from 'relay-runtime';
import { z } from 'zod';
import { inspectGitHubRepoForAskewStack } from '../askew/stackConfig';
import type {
  AskewStackRelationship,
  AskewStackService,
} from '../askew/stackConfig';
import { db } from '../db';
import { projectsTable, stacks } from '../db/schema';
import { makeRailwayGraphQLRequest } from '../railway/railwayGraphql';
import type { stacksCreateRailwayEnvironmentMutation } from './__generated__/stacksCreateRailwayEnvironmentMutation.graphql';
import type {
  stacksCreateRailwayServiceMutation,
  stacksCreateRailwayServiceMutation$variables,
} from './__generated__/stacksCreateRailwayServiceMutation.graphql';
import type { stacksDeployRailwayServiceMutation } from './__generated__/stacksDeployRailwayServiceMutation.graphql';
import type { stacksDeleteRailwayEnvironmentMutation } from './__generated__/stacksDeleteRailwayEnvironmentMutation.graphql';
import type { stacksRailwayEnvironmentDetailsQuery } from './__generated__/stacksRailwayEnvironmentDetailsQuery.graphql';
import type { stacksRailwayEnvironmentsQuery } from './__generated__/stacksRailwayEnvironmentsQuery.graphql';
import type { stacksRailwayTemplateQuery } from './__generated__/stacksRailwayTemplateQuery.graphql';
import type { stacksRailwayWorkspaceForTemplateQuery } from './__generated__/stacksRailwayWorkspaceForTemplateQuery.graphql';
import type { stacksTemplateDeployV2Mutation } from './__generated__/stacksTemplateDeployV2Mutation.graphql';
import type {
  stacksUpsertRailwayServiceVariablesMutation,
  stacksUpsertRailwayServiceVariablesMutation$variables,
} from './__generated__/stacksUpsertRailwayServiceVariablesMutation.graphql';
import type { stacksUpdateRailwayServiceInstanceMutation } from './__generated__/stacksUpdateRailwayServiceInstanceMutation.graphql';

const { graphql } = RelayRuntime;

const STACK_STEP_IDS = [
  'inspect_config',
  'resolve_environment',
  'create_stack_services',
  'create_dev_server',
  'apply_relationships',
  'persist_stack',
] as const;

type StackStepId = (typeof STACK_STEP_IDS)[number];

const railwayTemplateQuery = graphql`
  query stacksRailwayTemplateQuery($code: String, $id: String) {
    template(code: $code, id: $id) {
      id
      code
      serializedConfig
    }
  }
`;

const stacksTemplateDeployV2 = graphql`
  mutation stacksTemplateDeployV2Mutation($input: TemplateDeployV2Input!) {
    templateDeployV2(input: $input) {
      projectId
      workflowId
    }
  }
`;

const stacksRailwayWorkspaceForTemplate = graphql`
  query stacksRailwayWorkspaceForTemplateQuery {
    me {
      workspaces {
        id
      }
    }
  }
`;

const stacksDeleteRailwayEnvironmentMutation = graphql`
  mutation stacksDeleteRailwayEnvironmentMutation($id: String!) {
    environmentDelete(id: $id)
  }
`;


const getStacksForProjectSchema = z.object({
  projectId: z.number().int().positive(),
});

const getStackPreviewForProjectSchema = z.object({
  projectId: z.number().int().positive(),
});

const createStackSchema = z
  .object({
    projectId: z.number().int().positive(),
    name: z.string().trim().min(1).max(255).optional(),
    environmentMode: z.enum(['new', 'existing']),
    environmentId: z.string().trim().min(1).optional(),
    devServiceName: z.string().trim().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.environmentMode === 'existing' && !data.environmentId) {
      ctx.addIssue({
        code: 'custom',
        message: 'Select an existing environment.',
        path: ['environmentId'],
      });
    }
  });

const deleteStackSchema = z.object({
  projectId: z.number().int().positive(),
  stackId: z.number().int().positive(),
});

export const getStacksForProject = createServerFn({ method: 'GET' })
  .inputValidator((data: unknown) => getStacksForProjectSchema.parse(data))
  .handler(async ({ data }) => {
    return db.query.stacks.findMany({
      where: eq(stacks.projectId, data.projectId),
      orderBy: (table, { desc }) => [desc(table.id)],
    });
  });

export const getRailwayEnvironmentsForProject = createServerFn({
  method: 'GET',
})
  .inputValidator((data: unknown) => getStacksForProjectSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, data.projectId),
    });

    if (!project) {
      throw new Error(`Project ${data.projectId} not found.`);
    }

    if (!project.railwayProjectID) {
      return [];
    }

    const environments = await listRailwayEnvironments(
      project.railwayProjectID,
    );
    return environments;
  });

export const getStackPreviewForProject = createServerFn({
  method: 'GET',
})
  .inputValidator((data: unknown) =>
    getStackPreviewForProjectSchema.parse(data),
  )
  .handler(async ({ data }) => {
    const project = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, data.projectId),
    });

    if (!project) {
      throw new Error(`Project ${data.projectId} not found.`);
    }

    if (!project.githubRepo) {
      return null;
    }

    try {
      const stackConfig = await inspectGitHubRepoForAskewStack(
        project.githubRepo,
      );
      const devServiceOptions = getDevServiceOptions(stackConfig.services);
      if (!devServiceOptions.length) {
        throw new Error(
          'askew.stack.toml must define at least one dev-capable container service (dev.path, dev.install_command, dev.start_dev_command, or language).',
        );
      }
      const selectedDevServiceName = chooseDevServiceName(
        devServiceOptions,
        stackConfig.devService,
      );
      const nonDevServices = stackConfig.services.filter(
        (service) =>
          service.kind !== 'dev_server' &&
          service.name !== selectedDevServiceName,
      );
      const selectedDevService = stackConfig.services.find(
        (service) => service.name === selectedDevServiceName,
      );

      return {
        stackName: stackConfig.stackName,
        configBranch: stackConfig.configBranch,
        relationships: stackConfig.relationships,
        selectedDevServiceName,
        devServiceOptions,
        services: [
          ...nonDevServices.map((service) => ({
            name: service.name,
            kind: service.kind,
            image: service.image,
            dockerfile: service.dockerfile,
            rootDirectory: service.rootDirectory,
            templateId: service.templateId,
            source: 'stack' as const,
          })),
          ...(selectedDevService
            ? [
                {
                  name: `${selectedDevServiceName}-<random>`,
                  kind: 'dev_server' as const,
                  image: selectedDevService.image,
                  dockerfile: selectedDevService.dockerfile,
                  rootDirectory: selectedDevService.rootDirectory,
                  templateId: undefined,
                  source: 'dev_server' as const,
                },
              ]
            : []),
        ],
      };
    } catch (error) {
      return {
        error:
          error instanceof Error && error.message
            ? error.message
            : 'Unable to read askew.stack.toml right now.',
      };
    }
  });

export const createStackForProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => createStackSchema.parse(data))
  .handler(async ({ data }) => {
    const traceId = `stack-${randomNameSuffix()}`;
    const log = (
      level: 'info' | 'error',
      message: string,
      details?: Record<string, unknown>,
    ) => {
      const payload = details ? { traceId, ...details } : { traceId };
      if (level === 'error') {
        console.error(`[stack:create] ${message}`, payload);
        return;
      }
      console.info(`[stack:create] ${message}`, payload);
    };
    const runStackStep = async <T>(
      stepId: StackStepId,
      label: string,
      action: () => Promise<T>,
    ) => {
      log('info', 'step:start', { stepId, label });
      try {
        const result = await action();
        log('info', 'step:success', { stepId, label });
        return result;
      } catch (error) {
        const errorMessage = toErrorMessage(error);
        log('error', 'step:failure', { stepId, label, error: errorMessage });
        throw new Error(`[stack-step:${stepId}] ${label}: ${errorMessage}`);
      }
    };

    log('info', 'request:received', {
      projectId: data.projectId,
      environmentMode: data.environmentMode,
      hasEnvironmentId: Boolean(data.environmentId),
      hasDevServiceName: Boolean(data.devServiceName),
    });
    const project = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, data.projectId),
    });

    if (!project) {
      throw new Error(`Project ${data.projectId} not found.`);
    }

    if (!project.railwayProjectID) {
      throw new Error(
        'This project does not have a Railway project attached yet.',
      );
    }

    if (!project.githubRepo) {
      throw new Error('This project is missing a GitHub repository.');
    }
    const railwayProjectId = project.railwayProjectID;
    const githubRepo = project.githubRepo;

    const stackConfig = await runStackStep(
      'inspect_config',
      'Inspect askew.stack.toml',
      async () => inspectGitHubRepoForAskewStack(githubRepo),
    );
    const devServiceOptions = getDevServiceOptions(stackConfig.services);
    if (!devServiceOptions.length) {
      throw new Error(
        'askew.stack.toml must define at least one dev-capable container service (dev.path, dev.install_command, dev.start_dev_command, or language).',
      );
    }
    const selectedDevServiceName = chooseDevServiceName(
      devServiceOptions,
      data.devServiceName ?? stackConfig.devService,
    );
    const selectedDevService = stackConfig.services.find(
      (service) => service.name === selectedDevServiceName,
    );
    if (!selectedDevService) {
      throw new Error(
        `Dev service "${selectedDevServiceName}" was not found in askew.stack.toml.`,
      );
    }
    const stackName = data.name?.trim() || stackConfig.stackName;
    const nonDevServices = stackConfig.services.filter(
      (service) =>
        service.kind !== 'dev_server' &&
        service.name !== selectedDevServiceName,
    );

    const environment = await runStackStep(
      'resolve_environment',
      data.environmentMode === 'new'
        ? 'Create Railway environment'
        : 'Load Railway environment details',
      async () =>
        data.environmentMode === 'new'
          ? createRailwayEnvironment(railwayProjectId)
          : getRailwayEnvironmentDetails(
              railwayProjectId,
              data.environmentId!,
            ),
    );
    log('info', 'environment:resolved', {
      environmentId: environment.id,
      environmentName: environment.name,
      existingServiceCount: environment.serviceInstances.length,
    });
    const stackServiceSuffix = toRailwayNameFragment(environment.name);

    const existingServiceIDsByName = new Map(
      environment.serviceInstances.map((instance) => [
        instance.serviceName,
        instance.serviceId,
      ]),
    );
    const railwayServiceIDByLogicalName = new Map<string, string>();
    const railwayServiceNameByLogicalName = new Map<string, string>();

    await runStackStep(
      'create_stack_services',
      `Create or reuse ${nonDevServices.length} stack service(s)`,
      async () => {
        for (const service of nonDevServices) {
          const desiredServiceName = composeStackServiceName(
            service.name,
            stackServiceSuffix,
          );
          const existingServiceMatch =
            existingServiceIDsByName.get(desiredServiceName) ??
            existingServiceIDsByName.get(service.name);

          if (existingServiceMatch) {
            const matchedServiceName = existingServiceIDsByName.has(
              desiredServiceName,
            )
              ? desiredServiceName
              : service.name;
            log('info', 'service:reuse', {
              serviceName: service.name,
              railwayServiceName: matchedServiceName,
              railwayServiceId: existingServiceMatch,
            });
            railwayServiceIDByLogicalName.set(service.name, existingServiceMatch);
            railwayServiceNameByLogicalName.set(service.name, matchedServiceName);
            continue;
          }

          log('info', 'service:create:start', {
            serviceName: service.name,
            railwayServiceName: desiredServiceName,
            kind: service.kind,
          });
          if (service.kind === 'managed') {
            // Managed template services are provisioned via templateDeployV2, not serviceInstanceDeployV2.
            const createdManagedService = await createManagedRailwayService({
              railwayProjectId,
              railwayEnvironmentId: environment.id,
              service: {
                ...service,
                name: desiredServiceName,
              },
            });
            log('info', 'service:create:success', {
              serviceName: service.name,
              railwayServiceId: createdManagedService.id,
            });
            railwayServiceIDByLogicalName.set(service.name, createdManagedService.id);
            railwayServiceNameByLogicalName.set(
              service.name,
              createdManagedService.name,
            );
            continue;
          }

          const createdService = await createRailwayService({
            railwayProjectId,
            railwayEnvironmentId: environment.id,
            githubRepo,
            configBranch: stackConfig.configBranch,
            service: {
              ...service,
              name: desiredServiceName,
            },
          });

          await deployRailwayService({
            railwayEnvironmentId: environment.id,
            railwayServiceId: createdService.id,
            serviceKind: service.kind,
          });

          log('info', 'service:create:success', {
            serviceName: service.name,
            railwayServiceId: createdService.id,
          });
          railwayServiceIDByLogicalName.set(service.name, createdService.id);
          railwayServiceNameByLogicalName.set(service.name, createdService.name);
        }
      },
    );

    const devServerService = await runStackStep(
      'create_dev_server',
      `Create dev server for "${selectedDevServiceName}"`,
      async () => {
        const createdService = await createRailwayDevServer({
          railwayProjectId,
          railwayEnvironmentId: environment.id,
          githubRepo,
          configBranch: stackConfig.configBranch,
          stackServiceSuffix,
          devServiceName: selectedDevServiceName,
          devServiceLanguage: selectedDevService.language,
          devServerImage: selectedDevService.image,
          devServerDockerfile: selectedDevService.dockerfile,
          devServerRootDirectory: selectedDevService.rootDirectory,
          devInstallCommand: selectedDevService.devInstallCommand,
          devStartDevCommand: selectedDevService.devStartDevCommand,
        });

        await upsertRailwayServiceVariables({
          railwayProjectId,
          railwayEnvironmentId: environment.id,
          railwayServiceId: createdService.id,
          variables: {
            ASKEW_DEV_AGENT: 'opencode',
            OPENCODE_HOST: '0.0.0.0',
            OPENCODE_PUBLIC_URL:
              '${{' + `${createdService.name}.RAILWAY_PUBLIC_DOMAIN` + '}}',
          },
        });

        await deployRailwayService({
          railwayEnvironmentId: environment.id,
          railwayServiceId: createdService.id,
        });
        return createdService;
      },
    );

    railwayServiceIDByLogicalName.set(
      selectedDevServiceName,
      devServerService.id,
    );
    railwayServiceNameByLogicalName.set(
      selectedDevServiceName,
      devServerService.name,
    );

    await runStackStep(
      'apply_relationships',
      `Apply ${stackConfig.relationships.length} relationship(s)`,
      async () =>
        applyServiceRelationships({
          railwayProjectId,
          railwayEnvironmentId: environment.id,
          relationships: stackConfig.relationships,
          railwayServiceIDByLogicalName,
          railwayServiceNameByLogicalName,
        }),
    );

    const stack = await runStackStep(
      'persist_stack',
      'Persist stack record',
      async () => {
        const [createdStack] = await db
          .insert(stacks)
          .values({
            name: stackName,
            devService: selectedDevServiceName,
            agent: 'opencode',
            projectId: project.id,
            railwayEnvironmentID: environment.id,
            railwayEnvironmentName: environment.name,
            railwayDevServiceID: devServerService.id,
            environmentMode: data.environmentMode,
          })
          .returning();
        return createdStack;
      },
    );

    log('info', 'request:success', {
      stackId: stack.id,
      stackName: stack.name,
      railwayEnvironmentId: environment.id,
      railwayDevServiceId: devServerService.id,
    });
    return stack;
  });

export const deleteStackForProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => deleteStackSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, data.projectId),
    });
    if (!project) {
      throw new Error(`Project ${data.projectId} not found.`);
    }

    const stack = await db.query.stacks.findFirst({
      where: and(eq(stacks.id, data.stackId), eq(stacks.projectId, data.projectId)),
    });
    if (!stack) {
      throw new Error(`Stack ${data.stackId} not found.`);
    }

    if (stack.railwayEnvironmentID) {
      await makeRailwayGraphQLRequest<stacksDeleteRailwayEnvironmentMutation>(
        stacksDeleteRailwayEnvironmentMutation,
        {
          id: stack.railwayEnvironmentID,
        },
      );
    }

    await db
      .delete(stacks)
      .where(and(eq(stacks.id, data.stackId), eq(stacks.projectId, data.projectId)));

    return { id: data.stackId };
  });

async function listRailwayEnvironments(railwayProjectId: string) {
  const data = await makeRailwayGraphQLRequest<stacksRailwayEnvironmentsQuery>(
    graphql`
      query stacksRailwayEnvironmentsQuery($projectId: String!) {
        environments(projectId: $projectId, first: 100) {
          edges {
            node {
              id
              name
            }
          }
        }
      }
    `,
    {
      projectId: railwayProjectId,
    },
  );

  return data.environments.edges.map((edge) => edge.node);
}

async function getRailwayEnvironmentDetails(
  railwayProjectId: string,
  railwayEnvironmentId: string,
) {
  const data =
    await makeRailwayGraphQLRequest<stacksRailwayEnvironmentDetailsQuery>(
      graphql`
        query stacksRailwayEnvironmentDetailsQuery(
          $environmentId: String!
          $projectId: String!
        ) {
          environment(id: $environmentId, projectId: $projectId) {
            id
            name
            serviceInstances(first: 100) {
              edges {
                node {
                  serviceId
                  serviceName
                }
              }
            }
          }
        }
      `,
      {
        environmentId: railwayEnvironmentId,
        projectId: railwayProjectId,
      },
    );

  return {
    id: data.environment.id,
    name: data.environment.name,
    serviceInstances: data.environment.serviceInstances.edges.map(
      (edge) => edge.node,
    ),
  };
}

async function createRailwayEnvironment(railwayProjectId: string) {
  const name = `stack-${randomNameSuffix()}`;
  const data =
    await makeRailwayGraphQLRequest<stacksCreateRailwayEnvironmentMutation>(
      graphql`
        mutation stacksCreateRailwayEnvironmentMutation(
          $input: EnvironmentCreateInput!
        ) {
          environmentCreate(input: $input) {
            id
            name
          }
        }
      `,
      {
        input: {
          name,
          projectId: railwayProjectId,
          skipInitialDeploys: true,
        },
      },
    );

  return {
    id: data.environmentCreate.id,
    name: data.environmentCreate.name,
    serviceInstances: [] as Array<{ serviceId: string; serviceName: string }>,
  };
}

async function createRailwayService(input: {
  railwayProjectId: string;
  railwayEnvironmentId: string;
  githubRepo: string;
  configBranch: string;
  service: AskewStackService;
  allowRepoSourceWithoutImage?: boolean;
}) {
  if (
    input.service.kind === 'container' &&
    !input.service.image &&
    !input.service.dockerfile &&
    !input.allowRepoSourceWithoutImage
  ) {
    throw new Error(
      `Service "${input.service.name}" is missing image or dockerfile in askew.stack.toml.`,
    );
  }

  const createInput: stacksCreateRailwayServiceMutation$variables['input'] = {
    projectId: input.railwayProjectId,
    environmentId: input.railwayEnvironmentId,
    name: input.service.name,
  };

  if (input.service.kind === 'container') {
    if (input.service.image) {
      createInput.source = {
        image: input.service.image,
      };
    } else {
      createInput.source = {
        repo: normalizeGithubRepoSource(input.githubRepo),
      };
      createInput.branch = input.configBranch;
    }
  }

  if (input.service.kind === 'managed') {
    throw new Error(
      'Managed services must use templateDeployV2 flow, not serviceCreate.',
    );
  }

  const data =
    await makeRailwayGraphQLRequest<stacksCreateRailwayServiceMutation>(
      graphql`
        mutation stacksCreateRailwayServiceMutation(
          $input: ServiceCreateInput!
        ) {
          serviceCreate(input: $input) {
            id
            name
          }
        }
      `,
      {
        input: createInput,
      },
    );

  if (
    input.service.kind === 'container' &&
    (input.service.dockerfile || input.service.rootDirectory)
  ) {
    await updateRailwayServiceInstance({
      railwayEnvironmentId: input.railwayEnvironmentId,
      railwayServiceId: data.serviceCreate.id,
      dockerfilePath: input.service.dockerfile,
      rootDirectory: input.service.rootDirectory,
    });
  }

  return data.serviceCreate;
}

async function createRailwayDevServer(input: {
  railwayProjectId: string;
  railwayEnvironmentId: string;
  githubRepo: string;
  configBranch: string;
  stackServiceSuffix: string;
  devServiceName: string;
  devServiceLanguage?: string;
  devServerImage?: string;
  devServerDockerfile?: string;
  devServerRootDirectory?: string;
  devInstallCommand?: string;
  devStartDevCommand?: string;
}) {
  const createdService = await createRailwayService({
    railwayProjectId: input.railwayProjectId,
    railwayEnvironmentId: input.railwayEnvironmentId,
    githubRepo: input.githubRepo,
    configBranch: input.configBranch,
    allowRepoSourceWithoutImage: true,
    service: {
      kind: 'container',
      name: `${composeStackServiceName(input.devServiceName, input.stackServiceSuffix)}-${randomNameSuffix()}`,
      language: input.devServiceLanguage,
      image: input.devServerImage,
      dockerfile: input.devServerDockerfile,
      rootDirectory: input.devServerRootDirectory,
    },
  });

  const buildCommand = composeDevBuildCommand(
    input.devServiceLanguage,
    input.devInstallCommand,
  );
  const startCommand = composeDevStartCommand(
    input.devServiceLanguage,
    input.devStartDevCommand,
  );

  if (buildCommand || startCommand) {
    await updateRailwayServiceInstance({
      railwayEnvironmentId: input.railwayEnvironmentId,
      railwayServiceId: createdService.id,
      buildCommand,
      startCommand,
    });
  }

  return createdService;
}

async function updateRailwayServiceInstance(input: {
  railwayEnvironmentId: string;
  railwayServiceId: string;
  dockerfilePath?: string;
  rootDirectory?: string;
  buildCommand?: string;
  startCommand?: string;
}) {
  if (
    !input.dockerfilePath &&
    !input.rootDirectory &&
    !input.buildCommand &&
    !input.startCommand
  ) {
    return;
  }

  await makeRailwayGraphQLRequest<stacksUpdateRailwayServiceInstanceMutation>(
    graphql`
      mutation stacksUpdateRailwayServiceInstanceMutation(
        $environmentId: String!
        $serviceId: String!
        $input: ServiceInstanceUpdateInput!
      ) {
        serviceInstanceUpdate(
          environmentId: $environmentId
          serviceId: $serviceId
          input: $input
        )
      }
    `,
    {
      environmentId: input.railwayEnvironmentId,
      serviceId: input.railwayServiceId,
      input: {
        dockerfilePath: input.dockerfilePath,
        rootDirectory: input.rootDirectory,
        buildCommand: input.buildCommand,
        startCommand: input.startCommand,
      },
    },
  );
}

async function deployRailwayService(input: {
  railwayEnvironmentId: string;
  railwayServiceId: string;
  serviceKind?: AskewStackService['kind'];
}) {
  const maxAttempts = input.serviceKind === 'managed' ? 12 : 5;
  const waitMs = input.serviceKind === 'managed' ? 2500 : 1200;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await makeRailwayGraphQLRequest<stacksDeployRailwayServiceMutation>(
        graphql`
          mutation stacksDeployRailwayServiceMutation(
            $environmentId: String!
            $serviceId: String!
          ) {
            serviceInstanceDeployV2(
              environmentId: $environmentId
              serviceId: $serviceId
            )
          }
        `,
        {
          environmentId: input.railwayEnvironmentId,
          serviceId: input.railwayServiceId,
        },
      );
      return;
    } catch (error) {
      const deploymentMissing = isDeploymentNotFoundError(error);
      if (input.serviceKind === 'managed' && deploymentMissing) {
        console.warn('[stack:create] deploy:skip-managed-no-deployment', {
          serviceId: input.railwayServiceId,
          environmentId: input.railwayEnvironmentId,
        });
        return;
      }

      if (!deploymentMissing || attempt >= maxAttempts) {
        throw error;
      }

      console.warn('[stack:create] deploy:retry-not-ready', {
        serviceId: input.railwayServiceId,
        environmentId: input.railwayEnvironmentId,
        serviceKind: input.serviceKind ?? 'container',
        attempt,
        maxAttempts,
        waitMs,
      });
      await sleep(waitMs);
    }
  }
}

async function applyServiceRelationships(input: {
  railwayProjectId: string;
  railwayEnvironmentId: string;
  relationships: AskewStackRelationship[];
  railwayServiceIDByLogicalName: Map<string, string>;
  railwayServiceNameByLogicalName: Map<string, string>;
}) {
  if (!input.relationships.length) {
    return;
  }

  const variablesBySourceService = new Map<string, Record<string, string>>();

  for (const relationship of input.relationships) {
    const sourceServiceId = input.railwayServiceIDByLogicalName.get(
      relationship.sourceService,
    );
    if (!sourceServiceId) {
      throw new Error(
        `Relationship source "${relationship.sourceService}" is not a configured service.`,
      );
    }

    const referenceServiceName = input.railwayServiceNameByLogicalName.get(
      relationship.referenceService,
    );
    if (!referenceServiceName) {
      throw new Error(
        `Relationship target "${relationship.referenceService}" is not a configured service.`,
      );
    }

    const serviceVariables =
      variablesBySourceService.get(sourceServiceId) ?? Object.create(null);
    serviceVariables[relationship.targetEnvVar] =
      '${{' +
      `${referenceServiceName}.${relationship.referenceVariable}` +
      '}}';
    variablesBySourceService.set(sourceServiceId, serviceVariables);
  }

  for (const [serviceId, variables] of variablesBySourceService) {
    await upsertRailwayServiceVariables({
      railwayProjectId: input.railwayProjectId,
      railwayEnvironmentId: input.railwayEnvironmentId,
      railwayServiceId: serviceId,
      variables,
    });
  }
}

async function upsertRailwayServiceVariables(input: {
  railwayProjectId: string;
  railwayEnvironmentId: string;
  railwayServiceId: string;
  variables: Record<string, string>;
}) {
  const mutationInput: stacksUpsertRailwayServiceVariablesMutation$variables['input'] =
    {
      projectId: input.railwayProjectId,
      environmentId: input.railwayEnvironmentId,
      serviceId: input.railwayServiceId,
      skipDeploys: false,
      variables: input.variables,
    };

  await makeRailwayGraphQLRequest<stacksUpsertRailwayServiceVariablesMutation>(
    graphql`
      mutation stacksUpsertRailwayServiceVariablesMutation(
        $input: VariableCollectionUpsertInput!
      ) {
        variableCollectionUpsert(input: $input)
      }
    `,
    {
      input: mutationInput,
    },
  );
}

function randomNameSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

function composeStackServiceName(logicalServiceName: string, stackSuffix: string) {
  const baseName = toRailwayNameFragment(logicalServiceName);
  const maxSuffixLength = 24;
  const normalizedSuffix = stackSuffix.slice(0, maxSuffixLength);
  const maxBaseLength = Math.max(1, 60 - normalizedSuffix.length - 1);
  const normalizedBase = baseName.slice(0, maxBaseLength);
  return `${normalizedBase}-${normalizedSuffix}`;
}

function toRailwayNameFragment(input: string) {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return normalized || 'service';
}

function toErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Unexpected error. Please try again.';
}

function normalizeGithubRepoSource(repo: string) {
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

async function findRailwayTemplate(templateIdOrCode: string) {
  try {
    const byCode = await getRailwayTemplate({
      code: templateIdOrCode,
      id: null,
      lookupType: 'code',
      lookupValue: templateIdOrCode,
    });
    return byCode;
  } catch (error) {
    if (!(error instanceof RailwayTemplateNotFoundError)) {
      throw error;
    }
  }

  try {
    const byId = await getRailwayTemplate({
      code: null,
      id: templateIdOrCode,
      lookupType: 'id',
      lookupValue: templateIdOrCode,
    });
    return byId;
  } catch (error) {
    if (!(error instanceof RailwayTemplateNotFoundError)) {
      throw error;
    }
  }

  throw new Error(
    `Railway template "${templateIdOrCode}" was not found by code or ID.`,
  );
}

class RailwayTemplateNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RailwayTemplateNotFoundError';
  }
}

async function createManagedRailwayService(input: {
  railwayProjectId: string;
  railwayEnvironmentId: string;
  service: AskewStackService;
}) {
  const workspaceId = await getRailwayWorkspaceIdForTemplateDeploy();
  const template = await findRailwayTemplate(input.service.templateId ?? '');
  const templateServiceId = pickTemplateServiceIdFromTemplate(
    template.serializedConfig,
    input.service.templateServiceId,
  );
  const serializedConfig = buildSingleServiceSerializedTemplateConfig({
    serializedConfig: template.serializedConfig,
    templateServiceId,
    serviceName: input.service.name,
  });

  await makeRailwayGraphQLRequest<stacksTemplateDeployV2Mutation>(
    stacksTemplateDeployV2,
    {
      input: {
        projectId: input.railwayProjectId,
        environmentId: input.railwayEnvironmentId,
        templateId: template.id,
        workspaceId,
        serializedConfig,
      },
    },
  );

  return waitForServiceInEnvironmentByName({
    railwayProjectId: input.railwayProjectId,
    railwayEnvironmentId: input.railwayEnvironmentId,
    expectedServiceName: input.service.name,
    timeoutMs: 90_000,
    pollIntervalMs: 2_000,
  });
}

async function getRailwayWorkspaceIdForTemplateDeploy() {
  const data =
    await makeRailwayGraphQLRequest<stacksRailwayWorkspaceForTemplateQuery>(
      stacksRailwayWorkspaceForTemplate,
      {},
    );
  const workspaceId = data.me.workspaces[0]?.id;
  if (!workspaceId) {
    throw new Error(
      'No Railway workspace available for template deployment. Check token permissions.',
    );
  }

  return workspaceId;
}

async function getRailwayTemplate(input: {
  code: string | null;
  id: string | null;
  lookupType: 'code' | 'id';
  lookupValue: string;
}) {
  try {
    const response = await makeRailwayGraphQLRequest<stacksRailwayTemplateQuery>(
      railwayTemplateQuery,
      {
        code: input.code,
        id: input.id,
      },
    );
    return response.template;
  } catch (error) {
    if (isRailwayTemplateNotFoundError(error)) {
      throw new RailwayTemplateNotFoundError(
        `Railway template was not found by ${input.lookupType} "${input.lookupValue}".`,
      );
    }
    throw new Error(
      `Failed to fetch Railway template by ${input.lookupType} "${input.lookupValue}": ${toErrorMessage(error)}`,
    );
  }
}

function pickTemplateServiceIdFromTemplate(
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
    throw new Error('Railway template services are not in the expected format.');
  }

  const serviceIds = Object.keys(services);
  if (!serviceIds.length) {
    throw new Error('Railway template does not contain any services.');
  }

  return serviceIds;
}

function buildSingleServiceSerializedTemplateConfig(input: {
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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServiceInEnvironmentByName(input: {
  railwayProjectId: string;
  railwayEnvironmentId: string;
  expectedServiceName: string;
  timeoutMs: number;
  pollIntervalMs: number;
}) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < input.timeoutMs) {
    const environment = await getRailwayEnvironmentDetails(
      input.railwayProjectId,
      input.railwayEnvironmentId,
    );
    const match = environment.serviceInstances.find(
      (instance) => instance.serviceName === input.expectedServiceName,
    );
    if (match) {
      return {
        id: match.serviceId,
        name: match.serviceName,
      };
    }
    await sleep(input.pollIntervalMs);
  }

  throw new Error(
    `Timed out waiting for managed service "${input.expectedServiceName}" to appear in environment.`,
  );
}

function isRailwayTemplateNotFoundError(error: unknown) {
  const message = toErrorMessage(error).toLowerCase();
  return message.includes('template not found');
}

function isDeploymentNotFoundError(error: unknown) {
  return toErrorMessage(error).toLowerCase().includes('deployment not found');
}

function getDevServiceOptions(services: AskewStackService[]) {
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

function chooseDevServiceName(
  options: Array<{ name: string }>,
  preferredName?: string,
) {
  if (!options.length) {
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

function composeDevBuildCommand(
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

function composeDevStartCommand(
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
