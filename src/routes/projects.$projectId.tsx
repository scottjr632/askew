import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DevServerConnectionCard } from '@/components/DevServerConnectionCard';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ServiceRuntimeList } from '@/components/ServiceRuntimeList';
import {
  createRailwayProjectForProject,
  getProjectById,
} from '@/server/server-fns/projects';
import {
  createDevServerPublicDomainForStack,
  createStackForProject,
  deleteStackForProject,
  getRailwayEnvironmentsForProject,
  getStackRuntimeStatusesForProject,
  getStackPreviewForProject,
  getStacksForProject,
} from '@/server/server-fns/stacks';
import { isNonEmptyArray } from '@/lib/utils/isNonEmptyArray';
import { cn } from '@/lib/utils';
import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronUp,
  Circle,
  FolderKanban,
  Github,
  Layers,
  LoaderCircle,
  Plus,
  Train,
} from 'lucide-react';

const STACK_CREATION_STEP_IDS = [
  'inspect_config',
  'resolve_environment',
  'create_stack_services',
  'create_dev_server',
  'apply_relationships',
  'persist_stack',
] as const;

type StackCreationStepId = (typeof STACK_CREATION_STEP_IDS)[number];

const STACK_CREATION_STEPS: Array<{ id: StackCreationStepId; label: string }> =
  [
    { id: 'inspect_config', label: 'Inspect stack config' },
    { id: 'resolve_environment', label: 'Resolve Railway environment' },
    { id: 'create_stack_services', label: 'Create or reuse stack services' },
    { id: 'create_dev_server', label: 'Create dev server service' },
    { id: 'apply_relationships', label: 'Apply service relationships' },
    { id: 'persist_stack', label: 'Save stack record' },
  ];

interface StackDomainUrlOverride {
  opencodeUrl?: string | null;
  previewUrl?: string | null;
}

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

    const stacks = await getStacksForProject({
      data: {
        projectId,
      },
    });

    const railwayEnvironments = project.railwayProjectID
      ? await getRailwayEnvironmentsForProject({
          data: {
            projectId,
          },
        })
      : [];

    const stackPreview = await getStackPreviewForProject({
      data: {
        projectId,
      },
    });

    const stackRuntimeStatuses = await getStackRuntimeStatusesForProject({
      data: {
        projectId,
      },
    });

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
  const stackPreviewError =
    stackPreview && 'error' in stackPreview ? stackPreview.error : null;
  const stackPreviewData =
    stackPreview && !('error' in stackPreview) ? stackPreview : null;
  const router = useRouter();
  const [isCreatingRailwayProject, setIsCreatingRailwayProject] =
    useState(false);
  const [createRailwayError, setCreateRailwayError] = useState<string | null>(
    null,
  );
  const [stackName, setStackName] = useState(stackPreviewData?.stackName ?? '');
  const [environmentMode, setEnvironmentMode] = useState<'new' | 'existing'>(
    'new',
  );
  const [selectedEnvironmentId, setSelectedEnvironmentId] = useState<
    string | undefined
  >(railwayEnvironments[0]?.id);
  const [selectedDevServiceName, setSelectedDevServiceName] = useState<
    string | undefined
  >(
    stackPreviewData?.selectedDevServiceName ??
      stackPreviewData?.devServiceOptions[0]?.name,
  );
  const [isCreatingStack, setIsCreatingStack] = useState(false);
  const [createStackError, setCreateStackError] = useState<string | null>(null);
  const [stackCreatePhase, setStackCreatePhase] = useState<
    'idle' | 'running' | 'failed' | 'success'
  >('idle');
  const [failedStackStepId, setFailedStackStepId] =
    useState<StackCreationStepId | null>(null);
  const [runningStackStepIndex, setRunningStackStepIndex] = useState(0);
  const [deletingStackId, setDeletingStackId] = useState<number | null>(null);
  const [publishingDomainStackId, setPublishingDomainStackId] = useState<
    number | null
  >(null);
  const [publicDomainUrlOverrides, setPublicDomainUrlOverrides] = useState<
    Partial<Record<number, StackDomainUrlOverride>>
  >({});
  const [deleteStackError, setDeleteStackError] = useState<string | null>(null);
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  const stackProgressTimer = useRef<number | null>(null);
  const stackStatusPollInFlight = useRef(false);
  const [liveStackRuntimeStatuses, setLiveStackRuntimeStatuses] =
    useState(stackRuntimeStatuses);
  const hasProvisioningStacks = liveStackRuntimeStatuses.some(
    (stackStatus) => !stackStatus.isSettled,
  );
  const stackRuntimeStatusByStackId = new Map(
    liveStackRuntimeStatuses.map((stackStatus) => [
      stackStatus.stackId,
      stackStatus,
    ]),
  );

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
      setLiveStackRuntimeStatuses(nextStatuses);
    } catch (error) {
      console.warn('[stack:runtime-status] poll failed', {
        projectId: project.id,
        error: getErrorMessage(error),
      });
    } finally {
      stackStatusPollInFlight.current = false;
    }
  }, [project?.id]);

  useEffect(() => {
    if (!hasProvisioningStacks) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void pollStackRuntimeStatuses();
    }, 4_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [hasProvisioningStacks, pollStackRuntimeStatuses]);

  const effectiveSelectedEnvironmentId =
    selectedEnvironmentId &&
    railwayEnvironments.some(
      (environment) => environment.id === selectedEnvironmentId,
    )
      ? selectedEnvironmentId
      : railwayEnvironments[0]?.id;
  const effectiveSelectedDevServiceName =
    selectedDevServiceName &&
    stackPreviewData?.devServiceOptions.some(
      (service) => service.name === selectedDevServiceName,
    )
      ? selectedDevServiceName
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

    setCreateRailwayError(null);
    setIsCreatingRailwayProject(true);

    try {
      await createRailwayProjectForProject({
        data: {
          id: project.id,
        },
      });

      await router.invalidate();
      await pollStackRuntimeStatuses();
    } catch (error) {
      setCreateRailwayError(getErrorMessage(error));
    } finally {
      setIsCreatingRailwayProject(false);
    }
  }

  async function onCreateStack(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) {
      return;
    }

    setCreateStackError(null);
    setStackCreatePhase('running');
    setFailedStackStepId(null);
    setRunningStackStepIndex(0);
    setIsCreatingStack(true);
    const startedAt = Date.now();
    if (typeof window !== 'undefined') {
      if (stackProgressTimer.current) {
        window.clearInterval(stackProgressTimer.current);
      }
      stackProgressTimer.current = window.setInterval(() => {
        const elapsedMs = Date.now() - startedAt;
        const nextIndex = Math.min(
          STACK_CREATION_STEPS.length - 1,
          Math.floor(elapsedMs / 3000),
        );
        setRunningStackStepIndex(nextIndex);
      }, 600);
    }

    try {
      await createStackForProject({
        data: {
          projectId: project.id,
          name: stackName.trim() ? stackName : undefined,
          environmentMode,
          environmentId:
            environmentMode === 'existing'
              ? effectiveSelectedEnvironmentId
              : undefined,
          devServiceName: effectiveSelectedDevServiceName,
        },
      });
      setStackCreatePhase('success');
      setRunningStackStepIndex(STACK_CREATION_STEPS.length - 1);
      setIsCreateFormOpen(false);
      await router.invalidate();
      await pollStackRuntimeStatuses();
    } catch (error) {
      const rawMessage = getErrorMessage(error);
      const stepId = extractStackStepId(rawMessage);
      setStackCreatePhase('failed');
      setFailedStackStepId(stepId);
      setCreateStackError(stripStackStepPrefix(rawMessage));
    } finally {
      if (typeof window !== 'undefined' && stackProgressTimer.current) {
        window.clearInterval(stackProgressTimer.current);
        stackProgressTimer.current = null;
      }
      setIsCreatingStack(false);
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

    const confirmed =
      typeof window === 'undefined'
        ? true
        : window.confirm(
            `Delete stack "${input.stackName}" and Railway environment "${input.environmentName ?? 'unknown'}"? This cannot be undone.`,
          );
    if (!confirmed) {
      return;
    }

    setDeleteStackError(null);
    setDeletingStackId(input.stackId);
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
      setDeleteStackError(getErrorMessage(error));
    } finally {
      setDeletingStackId(null);
    }
  }

  async function onCreatePublicDomainForStack(stackId: number) {
    if (!project) {
      return;
    }

    setDeleteStackError(null);
    setPublishingDomainStackId(stackId);
    try {
      const createdDomain = await createDevServerPublicDomainForStack({
        data: {
          projectId: project.id,
          stackId,
        },
      });
      setPublicDomainUrlOverrides((previous) => ({
        ...previous,
        [stackId]: {
          opencodeUrl: createdDomain.opencode.url,
          previewUrl: createdDomain.preview ? createdDomain.preview.url : null,
        },
      }));
      await pollStackRuntimeStatuses();
    } catch (error) {
      setDeleteStackError(getErrorMessage(error));
    } finally {
      setPublishingDomainStackId(null);
    }
  }

  return (
    <div>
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
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-dust-grey-600">
                  Project
                </p>
                <h1 className="text-2xl font-semibold tracking-tight text-dust-grey-100 mt-1">
                  {project.name}
                </h1>
                <div className="flex items-center gap-3 mt-2">
                  {project.githubRepo ? (
                    <span className="font-mono text-xs text-dust-grey-500">
                      {project.githubRepo}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-2 pt-4">
                {project.githubRepo ? (
                  <Button asChild size="xs" variant="outline-dark">
                    <a
                      href={`https://github.com/${project.githubRepo}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Github size={13} />
                      Repository
                    </a>
                  </Button>
                ) : null}
                {project.railwayProjectID ? (
                  <Button asChild size="xs" variant="outline-dark">
                    <a
                      href={getRailwayProjectUrl(project.railwayProjectID)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Train size={13} />
                      Railway
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>

            <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
              <CardContent className="p-0 divide-y divide-dust-grey-800">
                <FieldGroup label="Infrastructure">
                  {project.railwayProjectID ? (
                    <FieldRow label="Railway project">
                      <span className="font-mono text-sm text-dust-grey-200 truncate block">
                        {project.railwayProjectID}
                      </span>
                    </FieldRow>
                  ) : (
                    <FieldRow label="Railway project">
                      <span className="text-sm text-dust-grey-600">
                        Not linked
                      </span>
                    </FieldRow>
                  )}
                </FieldGroup>

                {!project.railwayProjectID ? (
                  <div className="px-5 py-4">
                    <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-4 py-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-dust-grey-200">
                            Railway project required
                          </p>
                          <p className="text-xs text-dust-grey-500 mt-0.5">
                            Create a Railway project before deploying stacks.
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          onClick={onCreateRailwayProject}
                          disabled={isCreatingRailwayProject}
                        >
                          {isCreatingRailwayProject ? (
                            <LoaderCircle size={13} className="animate-spin" />
                          ) : null}
                          <Train size={13} />
                          Create Railway project
                        </Button>
                      </div>
                      {createRailwayError ? (
                        <ErrorBanner className="mt-3">
                          {createRailwayError}
                        </ErrorBanner>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="px-5 py-2.5">
                  <span className="text-xs text-dust-grey-600">
                    ID {project.id}
                  </span>
                </div>
              </CardContent>
            </Card>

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
                    variant={isCreateFormOpen ? 'outline-dark' : 'primary'}
                    onClick={() => setIsCreateFormOpen(!isCreateFormOpen)}
                  >
                    {isCreateFormOpen ? (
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

                {isCreateFormOpen ? (
                  <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
                    <CardContent className="px-5 py-5">
                      <form className="space-y-5" onSubmit={onCreateStack}>
                        <div className="space-y-1.5">
                          <Label
                            htmlFor="stack-name"
                            className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide"
                          >
                            Stack name
                          </Label>
                          <Input
                            id="stack-name"
                            value={stackName}
                            onChange={(event) =>
                              setStackName(event.target.value)
                            }
                            placeholder={
                              stackPreviewData?.stackName ?? 'askew-stack'
                            }
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
                            Dev service
                          </Label>
                          {stackPreviewError ? (
                            <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                              {stackPreviewError}
                            </div>
                          ) : stackPreviewData?.devServiceOptions.length ? (
                            <div className="grid gap-2 sm:grid-cols-2">
                              {stackPreviewData.devServiceOptions.map(
                                (service) => {
                                  const isSelected =
                                    effectiveSelectedDevServiceName ===
                                    service.name;
                                  return (
                                    <DevServiceCard
                                      key={service.name}
                                      name={service.name}
                                      startDevCommand={service.startDevCommand}
                                      installCommand={service.installCommand}
                                      previewPort={service.previewPort}
                                      agent={service.agent}
                                      image={service.image}
                                      dockerfile={service.dockerfile}
                                      language={service.language}
                                      selected={isSelected}
                                      onClick={() =>
                                        setSelectedDevServiceName(service.name)
                                      }
                                    />
                                  );
                                },
                              )}
                            </div>
                          ) : (
                            <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                              No dev services found. Add dev runtime metadata (
                              <code>dev.path</code>,{' '}
                              <code>dev.install_command</code>,{' '}
                              <code>dev.start_dev_command</code>, or{' '}
                              <code>dev.preview_port</code>, or{' '}
                              <code>language</code>) to a container service in
                              askew.stack.toml.
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
                            Environment
                          </Label>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="xs"
                              variant={
                                environmentMode === 'new'
                                  ? 'primary'
                                  : 'outline-dark'
                              }
                              onClick={() => setEnvironmentMode('new')}
                            >
                              New environment
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              variant={
                                environmentMode === 'existing'
                                  ? 'primary'
                                  : 'outline-dark'
                              }
                              onClick={() => setEnvironmentMode('existing')}
                            >
                              Existing environment
                            </Button>
                          </div>
                          <p className="text-xs text-dust-grey-500">
                            {environmentMode === 'new'
                              ? 'Creates a fresh environment with all services deployed.'
                              : 'Reuses existing services and deploys a new dev server.'}
                          </p>
                        </div>

                        <StackCreationProgress
                          phase={stackCreatePhase}
                          failedStepId={failedStackStepId}
                          runningStepIndex={runningStackStepIndex}
                          visible={
                            isCreatingStack ||
                            stackCreatePhase === 'failed' ||
                            stackCreatePhase === 'success'
                          }
                        />

                        {environmentMode === 'new' ? (
                          <div className="space-y-2">
                            <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
                              Services to deploy
                            </Label>
                            {stackPreviewError ? (
                              <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                                {stackPreviewError}
                              </div>
                            ) : stackServicesToDeploy.length ? (
                              <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/60 divide-y divide-dust-grey-800">
                                {stackServicesToDeploy.map((service) => (
                                  <div
                                    key={`${service.source}-${service.name}`}
                                    className="px-3 py-2"
                                  >
                                    <div className="flex items-center justify-between gap-3">
                                      <p className="font-mono text-xs text-dust-grey-200 truncate">
                                        {service.name}
                                      </p>
                                      <span className="text-[10px] uppercase tracking-wide text-dust-grey-500">
                                        {service.kind === 'dev_server'
                                          ? 'dev server'
                                          : service.kind}
                                      </span>
                                    </div>
                                    {service.image ? (
                                      <p className="text-[11px] text-dust-grey-500 mt-1 truncate">
                                        image: {service.image}
                                      </p>
                                    ) : null}
                                    {service.dockerfile ? (
                                      <p className="text-[11px] text-dust-grey-500 mt-1 truncate">
                                        dockerfile: {service.dockerfile}
                                      </p>
                                    ) : null}
                                    {service.templateId ? (
                                      <p className="text-[11px] text-dust-grey-500 mt-1 truncate">
                                        template: {service.templateId}
                                      </p>
                                    ) : null}
                                  </div>
                                ))}
                                <div className="px-3 py-2 text-[11px] text-dust-grey-600">
                                  Loaded from branch{' '}
                                  <span className="font-mono text-dust-grey-500">
                                    {stackPreviewData?.configBranch}
                                  </span>
                                  .
                                </div>
                              </div>
                            ) : (
                              <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                                No services were detected in askew.stack.toml.
                              </div>
                            )}
                            {stackPreviewData?.relationships.length ? (
                              <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 px-3 py-2">
                                <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-500 mb-1.5">
                                  Relationships
                                </p>
                                <ul className="space-y-1">
                                  {stackPreviewData.relationships.map(
                                    (relationship) => (
                                      <li
                                        key={`${relationship.sourceService}.${relationship.targetEnvVar}`}
                                        className="text-[11px] text-dust-grey-400 font-mono"
                                      >
                                        {relationship.sourceService}.
                                        {relationship.targetEnvVar} -&gt;{' '}
                                        {relationship.referenceService}.
                                        {relationship.referenceVariable}
                                      </li>
                                    ),
                                  )}
                                </ul>
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        {environmentMode === 'existing' ? (
                          <div className="space-y-2">
                            <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
                              Select environment
                            </Label>
                            {railwayEnvironments.length ? (
                              <div className="grid gap-2 sm:grid-cols-2">
                                {railwayEnvironments.map((environment) => (
                                  <Button
                                    key={environment.id}
                                    type="button"
                                    size="sm"
                                    variant={
                                      effectiveSelectedEnvironmentId ===
                                      environment.id
                                        ? 'primary'
                                        : 'outline-dark'
                                    }
                                    className="justify-start"
                                    onClick={() =>
                                      setSelectedEnvironmentId(environment.id)
                                    }
                                  >
                                    {environment.name}
                                  </Button>
                                ))}
                              </div>
                            ) : (
                              <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                                No existing environments found.
                              </div>
                            )}
                          </div>
                        ) : null}

                        {createStackError ? (
                          <ErrorBanner>{createStackError}</ErrorBanner>
                        ) : null}

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-dark"
                            onClick={() => setIsCreateFormOpen(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            variant="primary"
                            disabled={
                              isCreatingStack ||
                              !effectiveSelectedDevServiceName ||
                              (environmentMode === 'existing' &&
                                !effectiveSelectedEnvironmentId)
                            }
                          >
                            {isCreatingStack ? (
                              <LoaderCircle
                                size={13}
                                className="animate-spin"
                              />
                            ) : null}
                            Create stack
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                ) : null}

                <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
                  <CardContent className="p-0">
                    {deleteStackError ? (
                      <ErrorBanner className="m-4">
                        {deleteStackError}
                      </ErrorBanner>
                    ) : null}
                    {stacks.length ? (
                      <ul className="divide-y divide-dust-grey-800">
                        {stacks.map((stack) => {
                          const stackRuntimeStatus =
                            stackRuntimeStatusByStackId.get(stack.id);
                          const isProvisioning =
                            stackRuntimeStatus && !stackRuntimeStatus.isSettled;
                          const railwayEnvUrl =
                            project.railwayProjectID &&
                            stack.railwayEnvironmentID
                              ? getRailwayEnvironmentUrl(
                                  project.railwayProjectID,
                                  stack.railwayEnvironmentID,
                                )
                              : undefined;

                          return (
                            <li key={stack.id} className="px-5 py-4">
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={cn(
                                      'shrink-0 w-2 h-2 rounded-full',
                                      isProvisioning
                                        ? 'bg-dry-sage-400 animate-pulse'
                                        : 'bg-fern-400',
                                    )}
                                  />
                                  <p className="text-sm font-medium text-dust-grey-100 truncate">
                                    {stack.name}
                                  </p>
                                  <span className="text-xs text-dust-grey-500 truncate hidden sm:inline">
                                    {stack.railwayEnvironmentName ??
                                      'Unknown environment'}
                                  </span>
                                  {isProvisioning ? (
                                    <span className="shrink-0 text-[10px] font-medium text-dry-sage-400">
                                      provisioning
                                    </span>
                                  ) : null}
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {railwayEnvUrl ? (
                                    <Button
                                      asChild
                                      size="xs"
                                      variant="outline-dark"
                                    >
                                      <a
                                        href={railwayEnvUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        <Train size={13} />
                                        Environment
                                      </a>
                                    </Button>
                                  ) : null}
                                  {railwayEnvUrl ? (
                                    <Button
                                      type="button"
                                      size="xs"
                                      variant="destructive"
                                      disabled={deletingStackId === stack.id}
                                      onClick={() =>
                                        onDeleteStack({
                                          stackId: stack.id,
                                          stackName: stack.name,
                                          environmentName:
                                            stack.railwayEnvironmentName,
                                        })
                                      }
                                    >
                                      {deletingStackId === stack.id ? (
                                        <LoaderCircle
                                          size={13}
                                          className="animate-spin"
                                        />
                                      ) : null}
                                      Delete
                                    </Button>
                                  ) : null}
                                </div>
                              </div>

                              {stack.agent || stack.devService ? (
                                <div className="flex items-center gap-2 mt-1.5 ml-[18px]">
                                  {stack.agent ? (
                                    <span className="inline-flex items-center rounded-full bg-dust-grey-800 px-2 py-0.5 text-[10px] font-medium text-dust-grey-500">
                                      {stack.agent}
                                    </span>
                                  ) : null}
                                  {stack.devService ? (
                                    <span className="text-[11px] font-mono text-dust-grey-600 truncate">
                                      {stack.devService}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}

                              {stackRuntimeStatus?.services.length ||
                              stackRuntimeStatus?.devServer ? (
                                <div className="mt-3 space-y-2 ml-[18px]">
                                  {stackRuntimeStatus.devServer ? (
                                    <DevServerConnectionCard
                                      devServer={{
                                        ...stackRuntimeStatus.devServer,
                                        opencodeUrl:
                                          publicDomainUrlOverrides[stack.id]
                                            ?.opencodeUrl ??
                                          stackRuntimeStatus.devServer
                                            .opencodeUrl,
                                        previewUrl:
                                          publicDomainUrlOverrides[stack.id]
                                            ?.previewUrl ??
                                          stackRuntimeStatus.devServer
                                            .previewUrl,
                                      }}
                                      isCreatingPublicDomain={
                                        publishingDomainStackId === stack.id
                                      }
                                      onCreatePublicDomain={() =>
                                        onCreatePublicDomainForStack(stack.id)
                                      }
                                      railwayEnvironmentUrl={railwayEnvUrl}
                                      railwaySshCommand={
                                        project.railwayProjectID &&
                                        stack.railwayEnvironmentName
                                          ? `railway ssh --project ${quoteForShell(project.railwayProjectID)} --environment ${quoteForShell(stack.railwayEnvironmentName)} --service ${quoteForShell(stackRuntimeStatus.devServer.serviceName)}`
                                          : undefined
                                      }
                                    />
                                  ) : null}
                                  {stackRuntimeStatus.services.length ? (
                                    <ServiceRuntimeList
                                      services={stackRuntimeStatus.services}
                                    />
                                  ) : null}
                                </div>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <div className="px-5 py-10 text-center">
                        <Layers
                          size={18}
                          className="text-dust-grey-700 mx-auto mb-2"
                        />
                        <p className="text-sm text-dust-grey-400">
                          No stacks yet
                        </p>
                        <p className="text-xs text-dust-grey-600 mt-0.5">
                          Deploy services from your{' '}
                          <code className="text-dust-grey-500">
                            askew.stack.toml
                          </code>{' '}
                          into a Railway environment.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}

function FieldGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="px-5 py-4">
      <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600 mb-3">
        {label}
      </p>
      <dl className="space-y-3">{children}</dl>
    </div>
  );
}

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-xs text-dust-grey-500 shrink-0">{label}</dt>
      <dd className="text-right min-w-0 break-all">{children}</dd>
    </div>
  );
}

function DevServiceCard({
  name,
  startDevCommand,
  installCommand,
  previewPort,
  agent,
  image,
  dockerfile,
  language,
  selected,
  onClick,
}: {
  name: string;
  startDevCommand?: string;
  installCommand?: string;
  previewPort?: number;
  agent?: string;
  image?: string;
  dockerfile?: string;
  language?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        'group rounded-md border px-4 py-3 text-left transition-colors cursor-pointer',
        selected
          ? 'border-pine-teal-700 bg-pine-teal-950/40'
          : 'border-dust-grey-700 bg-dust-grey-900 hover:border-dust-grey-600',
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'text-sm font-medium truncate',
            selected ? 'text-pine-teal-300' : 'text-dust-grey-200',
          )}
        >
          {name}
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          {agent ? (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                selected
                  ? 'bg-pine-teal-900/60 text-pine-teal-400'
                  : 'bg-dust-grey-800 text-dust-grey-500',
              )}
            >
              {agent}
            </span>
          ) : null}
          {language ? (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                selected
                  ? 'bg-pine-teal-900/60 text-pine-teal-400'
                  : 'bg-dust-grey-800 text-dust-grey-500',
              )}
            >
              {language}
            </span>
          ) : null}
        </div>
      </div>
      <div className="mt-2 space-y-1">
        <DevServiceDetail
          label="opencode"
          value="opencode serve --hostname 0.0.0.0 --port $PORT"
          selected={selected}
        />
        {startDevCommand ? (
          <DevServiceDetail
            label="app"
            value={startDevCommand}
            selected={selected}
          />
        ) : null}
        {previewPort ? (
          <DevServiceDetail
            label="preview_port"
            value={String(previewPort)}
            selected={selected}
          />
        ) : null}
        {installCommand ? (
          <DevServiceDetail
            label="install"
            value={installCommand}
            selected={selected}
          />
        ) : null}
        {image ? (
          <DevServiceDetail label="image" value={image} selected={selected} />
        ) : null}
        {dockerfile ? (
          <DevServiceDetail
            label="dockerfile"
            value={dockerfile}
            selected={selected}
          />
        ) : null}
      </div>
    </button>
  );
}

function DevServiceDetail({
  label,
  value,
  selected,
}: {
  label: string;
  value: string;
  selected: boolean;
}) {
  return (
    <p className="flex items-baseline gap-1.5 text-[11px] font-mono truncate">
      <span
        className={cn(
          'shrink-0',
          selected ? 'text-pine-teal-500' : 'text-dust-grey-600',
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'truncate',
          selected ? 'text-pine-teal-300/80' : 'text-dust-grey-400',
        )}
      >
        {value}
      </span>
    </p>
  );
}

function ErrorBanner({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300',
        className,
      )}
    >
      <AlertCircle size={13} className="shrink-0" />
      {children}
    </div>
  );
}

function StackCreationProgress({
  phase,
  failedStepId,
  runningStepIndex,
  visible,
}: {
  phase: 'idle' | 'running' | 'failed' | 'success';
  failedStepId: StackCreationStepId | null;
  runningStepIndex: number;
  visible: boolean;
}) {
  if (!visible) {
    return null;
  }

  const failedStepIndex = failedStepId
    ? STACK_CREATION_STEPS.findIndex((step) => step.id === failedStepId)
    : -1;

  return (
    <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 px-3 py-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-500 mb-2">
        Stack creation progress
      </p>
      <ul className="space-y-1.5">
        {STACK_CREATION_STEPS.map((step, index) => {
          let status: 'pending' | 'in_progress' | 'complete' | 'failed' =
            'pending';

          if (phase === 'running') {
            if (index < runningStepIndex) {
              status = 'complete';
            } else if (index === runningStepIndex) {
              status = 'in_progress';
            }
          } else if (phase === 'success') {
            status = 'complete';
          } else if (phase === 'failed' && failedStepIndex >= 0) {
            if (index < failedStepIndex) {
              status = 'complete';
            } else if (index === failedStepIndex) {
              status = 'failed';
            }
          } else if (phase === 'failed') {
            status = 'failed';
          }

          return (
            <li
              key={step.id}
              className="flex items-center gap-2 text-xs text-dust-grey-400"
            >
              {status === 'complete' ? (
                <CheckCircle2
                  size={13}
                  className="shrink-0 text-pine-teal-400"
                />
              ) : status === 'in_progress' ? (
                <LoaderCircle
                  size={13}
                  className="shrink-0 animate-spin text-pine-teal-500"
                />
              ) : status === 'failed' ? (
                <AlertCircle size={13} className="shrink-0 text-rose-300" />
              ) : (
                <Circle size={13} className="shrink-0 text-dust-grey-700" />
              )}
              <span
                className={cn(
                  'truncate',
                  status === 'complete' && 'text-dust-grey-200',
                  status === 'failed' && 'text-rose-300',
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-dust-grey-500">
        {phase === 'running'
          ? 'Railway provisioning is in progress. Detailed per-request logs are available on the server.'
          : phase === 'failed'
            ? failedStepId
              ? 'Creation stopped at the highlighted step.'
              : 'Creation failed before a specific step could be identified.'
            : 'Stack creation completed successfully.'}
      </p>
    </div>
  );
}

function NotFoundState() {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="flex min-h-44 flex-col items-center justify-center gap-2 py-10 text-center">
        <FolderKanban size={18} className="text-dust-grey-600" />
        <p className="text-sm font-medium text-dust-grey-300">
          Project not found
        </p>
        <p className="text-xs text-dust-grey-600">
          This project may have been deleted.
        </p>
      </CardContent>
    </Card>
  );
}

function getRailwayProjectUrl(projectId: string) {
  return `https://railway.com/project/${projectId}`;
}

function getRailwayEnvironmentUrl(projectId: string, environmentId: string) {
  return `${getRailwayProjectUrl(projectId)}?environmentId=${environmentId}`;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Unexpected error. Please try again.';
}

function quoteForShell(value: string) {
  return `'${value.replaceAll("'", `'"'"'`)}'`;
}

function extractStackStepId(message: string): StackCreationStepId | null {
  const matched = message.match(/\[stack-step:([a-z_]+)\]/);
  const candidate = matched?.[1];
  if (!candidate) {
    return null;
  }

  if (isStackCreationStepId(candidate)) {
    return candidate;
  }

  return null;
}

function stripStackStepPrefix(message: string) {
  return message.replace(/\[stack-step:[a-z_]+\]\s*/g, '');
}

function isStackCreationStepId(value: string): value is StackCreationStepId {
  return STACK_CREATION_STEP_IDS.some((stepId) => stepId === value);
}
