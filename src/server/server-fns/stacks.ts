import { and, eq } from 'drizzle-orm';
import { createServerFn } from '@tanstack/react-start';
import { isNonEmptyArray } from '@/lib/utils/isNonEmptyArray';
import { z } from 'zod';
import {
  buildSingleServiceSerializedTemplateConfig,
  chooseDevServiceName,
  composeDevBuildCommand,
  composeDevStartCommand,
  composeStackServiceName,
  getDevServiceOptions,
  isDeploymentNotFoundError,
  isRailwayTemplateNotFoundError,
  normalizeGithubRepoSource,
  pickTemplateServiceIdFromTemplate,
  toRailwayNameFragment,
} from '@/lib/utils/stacksUtils';
import { randomNameSuffix } from '@/lib/utils/randomNameSuffix';
import { sleep } from '@/lib/utils/sleep';
import { toErrorMessage } from '@/lib/utils/toErrorMessage';
import { nullthrows } from '@/lib/utils/nullthrows';
import { inspectGitHubRepoForAskewStack } from '../askew/stackConfig';
import type {
  AskewStackRelationship,
  AskewStackService,
} from '../askew/stackConfig';
import { db } from '../db';
import { projectsTable, stacks } from '../db/schema';
import {
  createRailwayEnvironment as createRailwayEnvironmentRequest,
  createRailwayService as createRailwayServiceRequest,
  createRailwayServiceDomain as createRailwayServiceDomainRequest,
  deleteRailwayEnvironment,
  deployRailwayService as deployRailwayServiceRequest,
  getRailwayEnvironmentDetails as getRailwayEnvironmentDetailsRequest,
  getRailwayTemplate as getRailwayTemplateRequest,
  getRailwayWorkspaceIdForTemplateDeploy,
  listRailwayEnvironmentsForProject,
  restartRailwayDeployment as restartRailwayDeploymentRequest,
  stopRailwayDeployment as stopRailwayDeploymentRequest,
  templateDeployV2,
  updateRailwayServiceInstance as updateRailwayServiceInstanceRequest,
  upsertRailwayServiceVariables as upsertRailwayServiceVariablesRequest,
} from '../railway/stacks';
import type {
  stacksCreateRailwayServiceMutation$variables,
} from './__generated__/stacksCreateRailwayServiceMutation.graphql';
import type {
  stacksUpsertRailwayServiceVariablesMutation$variables,
} from './__generated__/stacksUpsertRailwayServiceVariablesMutation.graphql';

const STACK_STEP_IDS = [
  'inspect_config',
  'resolve_environment',
  'create_stack_services',
  'create_dev_server',
  'apply_relationships',
  'persist_stack',
] as const;

type StackStepId = (typeof STACK_STEP_IDS)[number];

const getStacksForProjectSchema = z.object({
  projectId: z.number().int().positive(),
});

const getStackPreviewForProjectSchema = z.object({
  projectId: z.number().int().positive(),
});

const getStackRuntimeStatusesForProjectSchema = z.object({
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

const createDevServerPublicDomainSchema = z.object({
  projectId: z.number().int().positive(),
  stackId: z.number().int().positive(),
});

const shutdownStackServiceSchema = z.object({
  projectId: z.number().int().positive(),
  stackId: z.number().int().positive(),
  serviceId: z.string().trim().min(1),
});

const shutdownAllStackServicesSchema = z.object({
  projectId: z.number().int().positive(),
  stackId: z.number().int().positive(),
});

const restartStackServiceSchema = z.object({
  projectId: z.number().int().positive(),
  stackId: z.number().int().positive(),
  serviceId: z.string().trim().min(1),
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
    const project = await getProjectOrThrow(data.projectId);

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
    const project = await getProjectOrThrow(data.projectId);

    if (!project.githubRepo) {
      return null;
    }

    try {
      const stackConfig = await inspectGitHubRepoForAskewStack(
        project.githubRepo,
      );
      const devServiceOptions = getDevServiceOptions(stackConfig.services);
      if (!isNonEmptyArray(devServiceOptions)) {
        throw new Error(
          'askew.stack.toml must define at least one dev-capable container service (dev.path, dev.install_command, dev.start_dev_command, dev.preview_port, or language).',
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

export const getStackRuntimeStatusesForProject = createServerFn({
  method: 'GET',
})
  .inputValidator((data: unknown) =>
    getStackRuntimeStatusesForProjectSchema.parse(data),
  )
  .handler(async ({ data }) => {
    const project = await getProjectOrThrow(data.projectId);

    if (!project.railwayProjectID) {
      return [];
    }
    const railwayProjectId = project.railwayProjectID;

    const projectStacks = await db.query.stacks.findMany({
      where: eq(stacks.projectId, data.projectId),
      orderBy: (table, { desc }) => [desc(table.id)],
    });

    const stackStatuses = await Promise.all(
      projectStacks.map(async (stack) => {
        if (!stack.railwayEnvironmentID) {
          return {
            stackId: stack.id,
            stackName: stack.name,
            railwayEnvironmentId: null,
            services: [],
            isSettled: true,
          };
        }

        const environment = await getRailwayEnvironmentDetails(
          railwayProjectId,
          stack.railwayEnvironmentID,
        );

        const services = environment.serviceInstances.map((instance) => {
          const containerStatuses =
            instance.latestDeployment?.instances.map(
              (deploymentInstance) => deploymentInstance.status,
            ) ?? [];
          const deploymentStatus = instance.latestDeployment?.status ?? null;
          const isStarting =
            deploymentStatus !== null &&
            !isTerminalDeploymentStatus(deploymentStatus);

          return {
            serviceId: instance.serviceId,
            serviceName: instance.serviceName,
            deploymentId: instance.latestDeployment?.id ?? null,
            deploymentStatus,
            deploymentUrl: instance.latestDeployment?.url ?? null,
            upstreamUrl: instance.upstreamUrl ?? null,
            serviceDomains: instance.serviceDomains,
            containerStatuses,
            isStarting,
          };
        });

        const devServer = services.find(
          (service) => service.serviceId === stack.railwayDevServiceID,
        );
        const opencodeDomain = devServer
          ? findBestDomainForTargetPort(devServer.serviceDomains, null)
          : null;
        const previewDomain =
          devServer && stack.devPreviewPort !== null
            ? findBestDomainForTargetPort(
                devServer.serviceDomains,
                stack.devPreviewPort,
              )
            : null;

        return {
          stackId: stack.id,
          stackName: stack.name,
          railwayEnvironmentId: stack.railwayEnvironmentID,
          services,
          devServer: devServer
            ? {
                serviceId: devServer.serviceId,
                serviceName: devServer.serviceName,
                deploymentStatus: devServer.deploymentStatus,
                opencodeSyncStatus: opencodeDomain?.syncStatus ?? null,
                previewSyncStatus: previewDomain?.syncStatus ?? null,
                previewPort: stack.devPreviewPort ?? null,
                opencodeUrl:
                  (opencodeDomain
                    ? `https://${opencodeDomain.domain}`
                    : null) ??
                  devServer.upstreamUrl ??
                  devServer.deploymentUrl ??
                  null,
                previewUrl: previewDomain
                  ? `https://${previewDomain.domain}`
                  : null,
              }
            : null,
          isSettled: services.every((service) => !service.isStarting),
        };
      }),
    );

    return stackStatuses;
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
    const project = await getProjectOrThrow(data.projectId);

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
    if (!isNonEmptyArray(devServiceOptions)) {
      throw new Error(
        'askew.stack.toml must define at least one dev-capable container service (dev.path, dev.install_command, dev.start_dev_command, dev.preview_port, or language).',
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
          : getRailwayEnvironmentDetails(railwayProjectId, data.environmentId!),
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
            railwayServiceIDByLogicalName.set(
              service.name,
              existingServiceMatch,
            );
            railwayServiceNameByLogicalName.set(
              service.name,
              matchedServiceName,
            );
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
            railwayServiceIDByLogicalName.set(
              service.name,
              createdManagedService.id,
            );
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
          railwayServiceNameByLogicalName.set(
            service.name,
            createdService.name,
          );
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
          devPreviewPort: selectedDevService.devPreviewPort,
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

        try {
          await createRailwayServiceDomain({
            environmentId: environment.id,
            serviceId: createdService.id,
          });
        } catch (error) {
          console.warn('[stack:create] domain:create:opencode-failed', {
            railwayServiceId: createdService.id,
            railwayEnvironmentId: environment.id,
            error: toErrorMessage(error),
          });
        }

        if (selectedDevService.devStartDevCommand?.trim()) {
          const previewPort = selectedDevService.devPreviewPort ?? 3000;
          try {
            await createRailwayServiceDomain({
              environmentId: environment.id,
              serviceId: createdService.id,
              targetPort: previewPort,
            });
          } catch (error) {
            console.warn('[stack:create] domain:create:preview-failed', {
              railwayServiceId: createdService.id,
              railwayEnvironmentId: environment.id,
              previewPort,
              error: toErrorMessage(error),
            });
          }
        }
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
            devPreviewPort:
              selectedDevService.devStartDevCommand?.trim()
                ? (selectedDevService.devPreviewPort ?? 3000)
                : null,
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

export const createDevServerPublicDomainForStack = createServerFn({
  method: 'POST',
})
  .inputValidator((data: unknown) =>
    createDevServerPublicDomainSchema.parse(data),
  )
  .handler(async ({ data }) => {
    const project = await getProjectOrThrow(data.projectId);
    if (!project.railwayProjectID) {
      throw new Error(
        'This project does not have a Railway project attached yet.',
      );
    }

    const stack = nullthrows(
      await db.query.stacks.findFirst({
        where: and(
          eq(stacks.id, data.stackId),
          eq(stacks.projectId, data.projectId),
        ),
      }),
      `Stack ${data.stackId} not found.`,
    );
    if (!stack.railwayEnvironmentID || !stack.railwayDevServiceID) {
      throw new Error(
        'Stack is missing Railway environment or dev service metadata.',
      );
    }

    const environment = await getRailwayEnvironmentDetails(
      project.railwayProjectID,
      stack.railwayEnvironmentID,
    );
    const devService = environment.serviceInstances.find(
      (instance) => instance.serviceId === stack.railwayDevServiceID,
    );
    if (!devService) {
      throw new Error('Dev service was not found in the stack environment.');
    }

    const opencodeDomain = await ensureServiceDomainForTargetPort({
      service: devService,
      environmentId: stack.railwayEnvironmentID,
      serviceId: stack.railwayDevServiceID,
      targetPort: null,
    });
    const previewDomain =
      stack.devPreviewPort !== null
        ? await ensureServiceDomainForTargetPort({
            service: devService,
            environmentId: stack.railwayEnvironmentID,
            serviceId: stack.railwayDevServiceID,
            targetPort: stack.devPreviewPort,
          })
        : null;

    return {
      opencode: opencodeDomain,
      preview: previewDomain,
    };
  });

export const shutdownStackServiceForProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => shutdownStackServiceSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await getProjectOrThrow(data.projectId);
    if (!project.railwayProjectID) {
      throw new Error(
        'This project does not have a Railway project attached yet.',
      );
    }

    const stack = nullthrows(
      await db.query.stacks.findFirst({
        where: and(
          eq(stacks.id, data.stackId),
          eq(stacks.projectId, data.projectId),
        ),
      }),
      `Stack ${data.stackId} not found.`,
    );
    if (!stack.railwayEnvironmentID) {
      throw new Error('Stack is missing Railway environment metadata.');
    }

    const environment = await getRailwayEnvironmentDetails(
      project.railwayProjectID,
      stack.railwayEnvironmentID,
    );
    const service = nullthrows(
      environment.serviceInstances.find(
        (instance) => instance.serviceId === data.serviceId,
      ),
      `Service ${data.serviceId} was not found in this stack environment.`,
    );
    if (!service.latestDeployment?.id) {
      throw new Error(
        `Service "${service.serviceName}" has no deployment to stop.`,
      );
    }

    const stopped = await stopRailwayDeployment(service.latestDeployment.id);
    if (!stopped) {
      throw new Error(
        `Railway refused to stop the deployment for "${service.serviceName}".`,
      );
    }

    return {
      serviceId: service.serviceId,
      serviceName: service.serviceName,
      deploymentId: service.latestDeployment.id,
      stopped,
    };
  });

export const shutdownAllStackServicesForProject = createServerFn({
  method: 'POST',
})
  .inputValidator((data: unknown) => shutdownAllStackServicesSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await getProjectOrThrow(data.projectId);
    if (!project.railwayProjectID) {
      throw new Error(
        'This project does not have a Railway project attached yet.',
      );
    }

    const stack = nullthrows(
      await db.query.stacks.findFirst({
        where: and(
          eq(stacks.id, data.stackId),
          eq(stacks.projectId, data.projectId),
        ),
      }),
      `Stack ${data.stackId} not found.`,
    );
    if (!stack.railwayEnvironmentID) {
      throw new Error('Stack is missing Railway environment metadata.');
    }

    const environment = await getRailwayEnvironmentDetails(
      project.railwayProjectID,
      stack.railwayEnvironmentID,
    );
    const deploymentsToStop = environment.serviceInstances
      .map((service) => ({
        serviceId: service.serviceId,
        serviceName: service.serviceName,
        deploymentId: service.latestDeployment?.id ?? null,
      }))
      .filter(
        (
          service,
        ): service is {
          serviceId: string;
          serviceName: string;
          deploymentId: string;
        } => Boolean(service.deploymentId),
      );

    if (!isNonEmptyArray(deploymentsToStop)) {
      return {
        stackId: stack.id,
        stoppedCount: 0,
      };
    }

    const stopResults = await Promise.all(
      deploymentsToStop.map(async (deployment) => ({
        ...deployment,
        stopped: await stopRailwayDeployment(deployment.deploymentId),
      })),
    );

    const rejectedStop = stopResults.find((result) => !result.stopped);
    if (rejectedStop) {
      throw new Error(
        `Railway refused to stop the deployment for "${rejectedStop.serviceName}".`,
      );
    }

    return {
      stackId: stack.id,
      stoppedCount: stopResults.length,
    };
  });

export const restartStackServiceForProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => restartStackServiceSchema.parse(data))
  .handler(async ({ data }) => {
    const project = await getProjectOrThrow(data.projectId);
    if (!project.railwayProjectID) {
      throw new Error(
        'This project does not have a Railway project attached yet.',
      );
    }

    const stack = nullthrows(
      await db.query.stacks.findFirst({
        where: and(
          eq(stacks.id, data.stackId),
          eq(stacks.projectId, data.projectId),
        ),
      }),
      `Stack ${data.stackId} not found.`,
    );
    if (!stack.railwayEnvironmentID) {
      throw new Error('Stack is missing Railway environment metadata.');
    }

    const environment = await getRailwayEnvironmentDetails(
      project.railwayProjectID,
      stack.railwayEnvironmentID,
    );
    const service = nullthrows(
      environment.serviceInstances.find(
        (instance) => instance.serviceId === data.serviceId,
      ),
      `Service ${data.serviceId} was not found in this stack environment.`,
    );

    const deploymentId = nullthrows(
      service.latestDeployment?.id,
      `Service "${service.serviceName}" has no deployment to restart.`,
    );
    const restarted = await restartRailwayDeployment(deploymentId);
    if (!restarted) {
      throw new Error(
        `Railway refused to restart the service "${service.serviceName}".`,
      );
    }

    return {
      serviceId: service.serviceId,
      serviceName: service.serviceName,
      deploymentId,
      restarted,
    };
  });

export const deleteStackForProject = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => deleteStackSchema.parse(data))
  .handler(async ({ data }) => {
    await getProjectOrThrow(data.projectId);

    const stack = await db.query.stacks.findFirst({
      where: and(
        eq(stacks.id, data.stackId),
        eq(stacks.projectId, data.projectId),
      ),
    });
    if (!stack) {
      throw new Error(`Stack ${data.stackId} not found.`);
    }

    if (stack.railwayEnvironmentID) {
      await deleteRailwayEnvironment(stack.railwayEnvironmentID);
    }

    await db
      .delete(stacks)
      .where(
        and(eq(stacks.id, data.stackId), eq(stacks.projectId, data.projectId)),
      );

    return { id: data.stackId };
  });

async function listRailwayEnvironments(railwayProjectId: string) {
  return listRailwayEnvironmentsForProject(railwayProjectId);
}

async function getProjectOrThrow(projectId: number) {
  return nullthrows(
    await db.query.projectsTable.findFirst({
      where: eq(projectsTable.id, projectId),
    }),
    `Project ${projectId} not found.`,
  );
}

async function getRailwayEnvironmentDetails(
  railwayProjectId: string,
  railwayEnvironmentId: string,
) {
  return getRailwayEnvironmentDetailsRequest({
    projectId: railwayProjectId,
    environmentId: railwayEnvironmentId,
  });
}

async function createRailwayEnvironment(railwayProjectId: string) {
  const name = `stack-${randomNameSuffix()}`;
  return createRailwayEnvironmentRequest({
    projectId: railwayProjectId,
    name,
  });
}

async function createRailwayServiceDomain(input: {
  environmentId: string;
  serviceId: string;
  targetPort?: number;
}) {
  return createRailwayServiceDomainRequest(input);
}

async function stopRailwayDeployment(deploymentId: string) {
  return stopRailwayDeploymentRequest({
    deploymentId,
  });
}

async function restartRailwayDeployment(deploymentId: string) {
  return restartRailwayDeploymentRequest({
    deploymentId,
  });
}

function matchesTargetPort(
  domainTargetPort: number | null | undefined,
  expectedTargetPort: number | null,
) {
  return (domainTargetPort ?? null) === expectedTargetPort;
}

function findBestDomainForTargetPort(
  domains: Array<{
    domain: string;
    syncStatus: string;
    targetPort: number | null | undefined;
  }>,
  targetPort: number | null,
) {
  const matchingDomains = domains.filter((domain) =>
    matchesTargetPort(domain.targetPort, targetPort),
  );
  if (!isNonEmptyArray(matchingDomains)) {
    return null;
  }

  const activeDomain = matchingDomains.find(
    (domain) => domain.syncStatus === 'ACTIVE',
  );
  if (activeDomain) {
    return activeDomain;
  }

  const creatingDomain = matchingDomains.find(
    (domain) => domain.syncStatus === 'CREATING',
  );
  if (creatingDomain) {
    return creatingDomain;
  }

  return matchingDomains[0];
}

async function ensureServiceDomainForTargetPort(input: {
  service: {
    serviceDomains: Array<{
      domain: string;
      syncStatus: string;
      targetPort: number | null | undefined;
    }>;
  };
  environmentId: string;
  serviceId: string;
  targetPort: number | null;
}) {
  const existingDomain = findBestDomainForTargetPort(
    input.service.serviceDomains,
    input.targetPort,
  );
  if (
    existingDomain &&
    (existingDomain.syncStatus === 'ACTIVE' ||
      existingDomain.syncStatus === 'CREATING')
  ) {
    return {
      domain: existingDomain.domain,
      syncStatus: existingDomain.syncStatus,
      targetPort: existingDomain.targetPort ?? null,
      url: `https://${existingDomain.domain}`,
    };
  }

  const createdDomain = await createRailwayServiceDomain({
    environmentId: input.environmentId,
    serviceId: input.serviceId,
    targetPort: input.targetPort ?? undefined,
  });

  return {
    domain: createdDomain.domain,
    syncStatus: createdDomain.syncStatus,
    targetPort: createdDomain.targetPort ?? null,
    url: `https://${createdDomain.domain}`,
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

  const data = await createRailwayServiceRequest({
    input: createInput,
  });

  if (
    input.service.kind === 'container' &&
    (input.service.dockerfile || input.service.rootDirectory)
  ) {
    await updateRailwayServiceInstance({
      railwayEnvironmentId: input.railwayEnvironmentId,
      railwayServiceId: data.id,
      dockerfilePath: input.service.dockerfile,
      rootDirectory: input.service.rootDirectory,
    });
  }

  return data;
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
  devPreviewPort?: number;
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
    input.devPreviewPort,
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

  await updateRailwayServiceInstanceRequest({
    environmentId: input.railwayEnvironmentId,
    serviceId: input.railwayServiceId,
    input: {
      dockerfilePath: input.dockerfilePath,
      rootDirectory: input.rootDirectory,
      buildCommand: input.buildCommand,
      startCommand: input.startCommand,
    },
  });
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
      await deployRailwayServiceRequest({
        environmentId: input.railwayEnvironmentId,
        serviceId: input.railwayServiceId,
      });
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
  if (!isNonEmptyArray(input.relationships)) {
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

  await upsertRailwayServiceVariablesRequest({
    input: mutationInput,
  });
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

function isTerminalDeploymentStatus(status: string) {
  return (
    status === 'SUCCESS' ||
    status === 'FAILED' ||
    status === 'CRASHED' ||
    status === 'REMOVED' ||
    status === 'SKIPPED' ||
    status === 'SLEEPING'
  );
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

  await templateDeployV2({
    input: {
      projectId: input.railwayProjectId,
      environmentId: input.railwayEnvironmentId,
      templateId: template.id,
      workspaceId,
      serializedConfig,
    },
  });

  return waitForServiceInEnvironmentByName({
    railwayProjectId: input.railwayProjectId,
    railwayEnvironmentId: input.railwayEnvironmentId,
    expectedServiceName: input.service.name,
    timeoutMs: 90_000,
    pollIntervalMs: 2_000,
  });
}

async function getRailwayTemplate(input: {
  code: string | null;
  id: string | null;
  lookupType: 'code' | 'id';
  lookupValue: string;
}) {
  try {
    return await getRailwayTemplateRequest({
      code: input.code,
      id: input.id,
    });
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
