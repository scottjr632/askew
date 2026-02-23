import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { SubmitEvent } from 'react';
import { ArrowLeft, ChevronUp, Layers, Plus } from 'lucide-react';
import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import { Button } from '@/client/components/ui/button';
import { NotFoundState } from '@/client/project-details/NotFoundState';
import { ProjectHeader } from '@/client/project-details/ProjectHeader';
import { ProjectInfrastructureCard } from '@/client/project-details/ProjectInfrastructureCard';
import { StackCreationForm } from '@/client/project-details/StackCreationForm';
import { StacksCard } from '@/client/project-details/StacksCard';
import {
  createInitialProjectDetailState,
  projectDetailReducer,
} from '@/client/project-details/state';
import { STACK_CREATION_STEPS } from '@/client/project-details/constants';
import {
  extractStackStepId,
  stripStackStepPrefix,
} from '@/client/project-details/helpers';
import {
  createRailwayProjectForProject,
  getProjectById,
} from '@/server/server-fns/projects';
import {
  createDevServerPublicDomainForStack,
  createStackForProject,
  deleteStackForProject,
  getRailwayEnvironmentsForProject,
  getStackPreviewForProject,
  getStackRuntimeStatusesForProject,
  getStacksForProject,
  restartStackServiceForProject,
  shutdownAllStackServicesForProject,
  shutdownStackServiceForProject,
} from '@/server/server-fns/stacks';
import { isNonEmptyArray } from '@/lib/utils/isNonEmptyArray';
import { sleep } from '@/lib/utils/sleep';
import { toErrorMessage } from '@/lib/utils/toErrorMessage';

export const Route = createFileRoute('/projects/$projectId')({
  loader: async ({ params }) => {
    const projectId = Number(params.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      throw new Error('Invalid project id.');
    }

    const project = await getProjectById({
      data: {
        id: projectId,
      },
    });

    if (!project) {
      return {
        project: null,
        stacks: [],
        railwayEnvironments: [],
        stackPreview: null,
        stackRuntimeStatuses: [],
      };
    }

    const [
      stacksResult,
      railwayEnvironmentsResult,
      stackPreviewResult,
      stackRuntimeStatusesResult,
    ] = await Promise.allSettled([
      getStacksForProject({
        data: {
          projectId,
        },
      }),
      project.railwayProjectID
        ? getRailwayEnvironmentsForProject({
            data: {
              projectId,
            },
          })
        : Promise.resolve([]),
      getStackPreviewForProject({
        data: {
          projectId,
        },
      }),
      getStackRuntimeStatusesForProject({
        data: {
          projectId,
        },
      }),
    ]);

    if (stacksResult.status === 'rejected') {
      console.warn('[project:loader] failed to load stacks', {
        projectId,
        error: toErrorMessage(stacksResult.reason),
      });
    }

    if (railwayEnvironmentsResult.status === 'rejected') {
      console.warn('[project:loader] failed to load railway environments', {
        projectId,
        error: toErrorMessage(railwayEnvironmentsResult.reason),
      });
    }

    if (stackPreviewResult.status === 'rejected') {
      console.warn('[project:loader] failed to load stack preview', {
        projectId,
        error: toErrorMessage(stackPreviewResult.reason),
      });
    }

    if (stackRuntimeStatusesResult.status === 'rejected') {
      console.warn('[project:loader] failed to load stack runtime statuses', {
        projectId,
        error: toErrorMessage(stackRuntimeStatusesResult.reason),
      });
    }

    const stacks = stacksResult.status === 'fulfilled' ? stacksResult.value : [];
    const railwayEnvironments =
      railwayEnvironmentsResult.status === 'fulfilled'
        ? railwayEnvironmentsResult.value
        : [];
    const stackPreview =
      stackPreviewResult.status === 'fulfilled' ? stackPreviewResult.value : null;
    const stackRuntimeStatuses =
      stackRuntimeStatusesResult.status === 'fulfilled'
        ? stackRuntimeStatusesResult.value
        : [];

    return {
      project,
      stacks,
      railwayEnvironments,
      stackPreview,
      stackRuntimeStatuses,
    };
  },
  component: ProjectDetailPage,
});

function ProjectDetailPage() {
  const {
    project,
    stacks,
    railwayEnvironments,
    stackPreview,
    stackRuntimeStatuses,
  } = Route.useLoaderData();
  const router = useRouter();

  const stackPreviewError =
    stackPreview && 'error' in stackPreview ? stackPreview.error ?? null : null;
  const stackPreviewData =
    stackPreview && !('error' in stackPreview) ? stackPreview : null;

  const [state, dispatch] = useReducer(
    projectDetailReducer,
    createInitialProjectDetailState({
      stackName: stackPreviewData?.stackName ?? '',
      selectedEnvironmentId: railwayEnvironments[0]?.id,
      selectedDevServiceName:
        stackPreviewData?.selectedDevServiceName ??
        stackPreviewData?.devServiceOptions[0]?.name,
      liveStackRuntimeStatuses: stackRuntimeStatuses,
    }),
  );

  const stackProgressTimer = useRef<number | null>(null);
  const stackStatusPollInFlight = useRef(false);

  const hasProvisioningStacks = state.liveStackRuntimeStatuses.some(
    (stackStatus) => !stackStatus.isSettled,
  );

  const stackRuntimeStatusByStackId = new Map(
    state.liveStackRuntimeStatuses.map((stackStatus) => [
      stackStatus.stackId,
      stackStatus,
    ]),
  );
  const restartingServiceIds = new Set(state.restartingServiceIds);
  const shuttingDownServiceIds = new Set(state.shuttingDownServiceIds);

  const pollStackRuntimeStatuses = useCallback(async () => {
    if (!project || stackStatusPollInFlight.current) {
      return;
    }

    stackStatusPollInFlight.current = true;
    try {
      const nextStatuses = await getStackRuntimeStatusesForProject({
        data: {
          projectId: project.id,
        },
      });
      dispatch({
        type: 'stackRuntimeStatusesUpdated',
        statuses: nextStatuses,
      });
    } catch (error) {
      console.warn('[stack:runtime-status] poll failed', {
        projectId: project.id,
        error: toErrorMessage(error),
      });
    } finally {
      stackStatusPollInFlight.current = false;
    }
  }, [project?.id]);

  useEffect(() => {
    if (!project) {
      return;
    }

    void pollStackRuntimeStatuses();

    const pollIntervalMs = hasProvisioningStacks ? 4_000 : 30_000;
    const intervalId = window.setInterval(() => {
      void pollStackRuntimeStatuses();
    }, pollIntervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [hasProvisioningStacks, pollStackRuntimeStatuses, project]);

  const effectiveSelectedEnvironmentId =
    state.selectedEnvironmentId &&
    railwayEnvironments.some(
      (environment) => environment.id === state.selectedEnvironmentId,
    )
      ? state.selectedEnvironmentId
      : railwayEnvironments[0]?.id;

  const effectiveSelectedDevServiceName =
    state.selectedDevServiceName &&
    stackPreviewData?.devServiceOptions.some(
      (service) => service.name === state.selectedDevServiceName,
    )
      ? state.selectedDevServiceName
      : stackPreviewData?.selectedDevServiceName &&
          stackPreviewData.devServiceOptions.some(
            (service) =>
              service.name === stackPreviewData.selectedDevServiceName,
          )
        ? stackPreviewData.selectedDevServiceName
        : stackPreviewData?.devServiceOptions[0]?.name;

  const selectedDevServiceOption =
    stackPreviewData && effectiveSelectedDevServiceName
      ? stackPreviewData.devServiceOptions.find(
          (service) => service.name === effectiveSelectedDevServiceName,
        )
      : undefined;

  const stackServicesToDeploy = stackPreviewData
    ? [
        ...stackPreviewData.services.filter(
          (service) => service.source === 'stack',
        ),
        ...(effectiveSelectedDevServiceName
          ? [
              {
                name: `${effectiveSelectedDevServiceName}-<random>`,
                kind: 'dev_server' as const,
                image: selectedDevServiceOption?.image,
                dockerfile: selectedDevServiceOption?.dockerfile,
                templateId: undefined,
                source: 'dev_server' as const,
              },
            ]
          : []),
      ]
    : [];

  async function onCreateRailwayProject() {
    if (!project) {
      return;
    }

    dispatch({
      type: 'createRailwayProjectStarted',
    });

    try {
      await createRailwayProjectForProject({
        data: {
          id: project.id,
        },
      });

      await router.invalidate();
      await pollStackRuntimeStatuses();
    } catch (error) {
      dispatch({
        type: 'createRailwayProjectFailed',
        error: toErrorMessage(error),
      });
    } finally {
      dispatch({
        type: 'createRailwayProjectFinished',
      });
    }
  }

  async function onCreateStack(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) {
      return;
    }

    dispatch({
      type: 'createStackStarted',
    });

    const startedAt = Date.now();
    if (stackProgressTimer.current) {
      window.clearInterval(stackProgressTimer.current);
    }

    stackProgressTimer.current = window.setInterval(() => {
      const elapsedMs = Date.now() - startedAt;
      const nextIndex = Math.min(
        STACK_CREATION_STEPS.length - 1,
        Math.floor(elapsedMs / 3000),
      );
      dispatch({
        type: 'createStackProgressUpdated',
        runningStepIndex: nextIndex,
      });
    }, 600);

    try {
      await createStackForProject({
        data: {
          projectId: project.id,
          name: state.stackName.trim() ? state.stackName : undefined,
          environmentMode: state.environmentMode,
          environmentId:
            state.environmentMode === 'existing'
              ? effectiveSelectedEnvironmentId
              : undefined,
          devServiceName: effectiveSelectedDevServiceName,
        },
      });
      dispatch({
        type: 'createStackSucceeded',
      });
      await router.invalidate();
      await pollStackRuntimeStatuses();
    } catch (error) {
      const rawMessage = toErrorMessage(error);
      const stepId = extractStackStepId(rawMessage);
      dispatch({
        type: 'createStackFailed',
        failedStepId: stepId,
        error: stripStackStepPrefix(rawMessage),
      });
    } finally {
      if (stackProgressTimer.current) {
        window.clearInterval(stackProgressTimer.current);
        stackProgressTimer.current = null;
      }
      dispatch({
        type: 'createStackFinished',
      });
    }
  }

  async function onDeleteStack(input: {
    stackId: number;
    stackName: string;
    environmentName: string | null;
  }) {
    if (!project) {
      return;
    }

    const confirmed = window.confirm(
      `Delete stack "${input.stackName}" and Railway environment "${input.environmentName ?? 'unknown'}"? This cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    dispatch({
      type: 'deleteStackStarted',
      stackId: input.stackId,
    });

    try {
      await deleteStackForProject({
        data: {
          projectId: project.id,
          stackId: input.stackId,
        },
      });
      await router.invalidate();
      await pollStackRuntimeStatuses();
    } catch (error) {
      dispatch({
        type: 'deleteStackFailed',
        error: toErrorMessage(error),
      });
    } finally {
      dispatch({
        type: 'deleteStackFinished',
      });
    }
  }

  async function onCreatePublicDomainForStack(stackId: number) {
    if (!project) {
      return;
    }

    dispatch({
      type: 'createPublicDomainStarted',
      stackId,
    });

    try {
      const createdDomain = await createDevServerPublicDomainForStack({
        data: {
          projectId: project.id,
          stackId,
        },
      });
      dispatch({
        type: 'createPublicDomainSucceeded',
        stackId,
        opencodeUrl: createdDomain.opencode.url,
        previewUrl: createdDomain.preview ? createdDomain.preview.url : null,
      });
      await pollStackRuntimeStatuses();
    } catch (error) {
      dispatch({
        type: 'createPublicDomainFailed',
        error: toErrorMessage(error),
      });
    } finally {
      dispatch({
        type: 'createPublicDomainFinished',
      });
    }
  }

  async function onShutdownStackService(input: {
    stackId: number;
    serviceId: string;
    serviceName: string;
  }) {
    if (!project) {
      return;
    }

    const confirmed = window.confirm(
      `Shutdown containers for service "${input.serviceName}"?`,
    );
    if (!confirmed) {
      return;
    }

    dispatch({
      type: 'shutdownServiceStarted',
      serviceId: input.serviceId,
    });

    try {
      await shutdownStackServiceForProject({
        data: {
          projectId: project.id,
          stackId: input.stackId,
          serviceId: input.serviceId,
        },
      });
      await sleep(1_000);
      await pollStackRuntimeStatuses();
    } catch (error) {
      dispatch({
        type: 'shutdownServiceFailed',
        error: toErrorMessage(error),
      });
    } finally {
      dispatch({
        type: 'shutdownServiceFinished',
        serviceId: input.serviceId,
      });
    }
  }

  async function onRestartStackService(input: {
    stackId: number;
    serviceId: string;
    serviceName: string;
  }) {
    if (!project) {
      return;
    }

    const confirmed = window.confirm(
      `Restart service "${input.serviceName}"?`,
    );
    if (!confirmed) {
      return;
    }

    dispatch({
      type: 'restartServiceStarted',
      serviceId: input.serviceId,
    });

    try {
      await restartStackServiceForProject({
        data: {
          projectId: project.id,
          stackId: input.stackId,
          serviceId: input.serviceId,
        },
      });
      await pollStackRuntimeStatuses();
    } catch (error) {
      dispatch({
        type: 'restartServiceFailed',
        error: toErrorMessage(error),
      });
    } finally {
      dispatch({
        type: 'restartServiceFinished',
        serviceId: input.serviceId,
      });
    }
  }

  async function onShutdownAllServicesForStack(input: {
    stackId: number;
    stackName: string;
  }) {
    if (!project) {
      return;
    }

    const confirmed = window.confirm(
      `Shutdown all containers in stack "${input.stackName}"?`,
    );
    if (!confirmed) {
      return;
    }

    dispatch({
      type: 'shutdownAllServicesStarted',
      stackId: input.stackId,
    });

    try {
      await shutdownAllStackServicesForProject({
        data: {
          projectId: project.id,
          stackId: input.stackId,
        },
      });
      await sleep(1_000);
      await pollStackRuntimeStatuses();
    } catch (error) {
      dispatch({
        type: 'shutdownAllServicesFailed',
        error: toErrorMessage(error),
      });
    } finally {
      dispatch({
        type: 'shutdownAllServicesFinished',
      });
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <div className="mb-6">
        <Button asChild size="xs" variant="ghost">
          <Link to="/">
            <ArrowLeft size={13} />
            Back to projects
          </Link>
        </Button>
      </div>

      {!project ? (
        <NotFoundState />
      ) : (
        <section className="space-y-8">
          <ProjectHeader project={project} />

          <ProjectInfrastructureCard
            project={project}
            isCreatingRailwayProject={state.isCreatingRailwayProject}
            createRailwayError={state.createRailwayError}
            onCreateRailwayProject={onCreateRailwayProject}
          />

          {project.railwayProjectID ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers size={14} className="text-dust-grey-500" />
                  <h2 className="text-sm font-medium text-dust-grey-100">
                    Stacks
                  </h2>
                  {isNonEmptyArray(stacks) ? (
                    <span className="text-xs text-dust-grey-600">
                      {stacks.length}
                    </span>
                  ) : null}
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant={state.isCreateFormOpen ? 'outline-dark' : 'primary'}
                  onClick={() =>
                    dispatch({
                      type: 'toggleCreateForm',
                    })
                  }
                >
                  {state.isCreateFormOpen ? (
                    <>
                      <ChevronUp size={13} />
                      Cancel
                    </>
                  ) : (
                    <>
                      <Plus size={13} />
                      New stack
                    </>
                  )}
                </Button>
              </div>

              {state.isCreateFormOpen ? (
                <StackCreationForm
                  onSubmit={onCreateStack}
                  stackName={state.stackName}
                  onStackNameChange={(value) =>
                    dispatch({
                      type: 'setStackName',
                      value,
                    })
                  }
                  stackPreviewError={stackPreviewError}
                  stackPreviewData={stackPreviewData}
                  effectiveSelectedDevServiceName={effectiveSelectedDevServiceName}
                  onSelectDevServiceName={(value) =>
                    dispatch({
                      type: 'setSelectedDevServiceName',
                      value,
                    })
                  }
                  environmentMode={state.environmentMode}
                  onEnvironmentModeChange={(value) =>
                    dispatch({
                      type: 'setEnvironmentMode',
                      value,
                    })
                  }
                  railwayEnvironments={railwayEnvironments}
                  effectiveSelectedEnvironmentId={effectiveSelectedEnvironmentId}
                  onSelectEnvironmentId={(value) =>
                    dispatch({
                      type: 'setSelectedEnvironmentId',
                      value,
                    })
                  }
                  stackServicesToDeploy={stackServicesToDeploy}
                  stackCreatePhase={state.stackCreatePhase}
                  failedStackStepId={state.failedStackStepId}
                  runningStackStepIndex={state.runningStackStepIndex}
                  isCreatingStack={state.isCreatingStack}
                  createStackError={state.createStackError}
                  onCancel={() =>
                    dispatch({
                      type: 'closeCreateForm',
                    })
                  }
                  canSubmit={
                    !state.isCreatingStack &&
                    Boolean(effectiveSelectedDevServiceName) &&
                    !(
                      state.environmentMode === 'existing' &&
                      !effectiveSelectedEnvironmentId
                    )
                  }
                />
              ) : null}

              <StacksCard
                stacks={stacks}
                stackRuntimeStatusByStackId={stackRuntimeStatusByStackId}
                projectRailwayProjectId={project.railwayProjectID}
                deletingStackId={state.deletingStackId}
                shuttingDownStackId={state.shuttingDownStackId}
                publishingDomainStackId={state.publishingDomainStackId}
                publicDomainUrlOverrides={state.publicDomainUrlOverrides}
                restartingServiceIds={restartingServiceIds}
                shuttingDownServiceIds={shuttingDownServiceIds}
                deleteStackError={state.deleteStackError}
                onDeleteStack={onDeleteStack}
                onCreatePublicDomainForStack={onCreatePublicDomainForStack}
                onShutdownAllServicesForStack={onShutdownAllServicesForStack}
                onRestartStackService={onRestartStackService}
                onShutdownStackService={onShutdownStackService}
              />
            </div>
          ) : null}
        </section>
      )}
    </main>
  );
}
