import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createRailwayProjectForProject,
  getProjectById,
} from '@/server/server-fns/projects';
import {
  createStackForProject,
  getRailwayEnvironmentsForProject,
  getStackPreviewForProject,
  getStacksForProject,
} from '@/server/server-fns/stacks';
import { cn } from '@/lib/utils';
import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  ChevronUp,
  FolderKanban,
  Github,
  Layers,
  LoaderCircle,
  Plus,
  Train,
} from 'lucide-react';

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

    return { project, stacks, railwayEnvironments, stackPreview };
  },
  component: ProjectDetailPage,
});

function ProjectDetailPage() {
  const { project, stacks, railwayEnvironments, stackPreview } =
    Route.useLoaderData();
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
  const [stackName, setStackName] = useState(project?.askewStack ?? '');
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
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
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
    setIsCreatingStack(true);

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
      setIsCreateFormOpen(false);
      await router.invalidate();
    } catch (error) {
      setCreateStackError(getErrorMessage(error));
    } finally {
      setIsCreatingStack(false);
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
            {/* --- Header --- */}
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
                  {project.askewStack ? (
                    <span className="text-xs text-dust-grey-600">
                      {project.askewStack}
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

            {/* --- Project details --- */}
            <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
              <CardContent className="p-0 divide-y divide-dust-grey-800">
                <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-dust-grey-800">
                  <FieldGroup label="Configuration">
                    <FieldRow label="Dev service">
                      <span className="font-mono text-sm text-dust-grey-200">
                        {project.devService ?? '—'}
                      </span>
                    </FieldRow>
                    <FieldRow label="Agent">
                      <span className="text-sm text-dust-grey-200">
                        {project.agent ?? '—'}
                      </span>
                    </FieldRow>
                  </FieldGroup>

                  <FieldGroup label="Infrastructure">
                    {project.railwayProjectID ? (
                      <FieldRow label="Railway project">
                        <span className="font-mono text-sm text-dust-grey-200 truncate block max-w-48">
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
                </div>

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

            {/* --- Stacks --- */}
            {project.railwayProjectID ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers size={14} className="text-dust-grey-500" />
                    <h2 className="text-sm font-medium text-dust-grey-100">
                      Stacks
                    </h2>
                    {stacks.length > 0 ? (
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
                            placeholder={project.askewStack ?? 'askew-stack'}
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
                              No dev services found. Add{' '}
                              <code>dev.start_dev_command</code> to a service in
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
                    {stacks.length ? (
                      <ul className="divide-y divide-dust-grey-800">
                        {stacks.map((stack) => (
                          <li key={stack.id} className="px-5 py-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-dust-grey-100 truncate">
                                  {stack.name}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="inline-flex items-center rounded-full border border-dust-grey-700 bg-dust-grey-900 px-2 py-0.5 text-[10px] font-medium text-dust-grey-400">
                                    {stack.environmentMode === 'existing'
                                      ? 'existing env'
                                      : 'new env'}
                                  </span>
                                  <span className="text-xs text-dust-grey-500 truncate">
                                    {stack.railwayEnvironmentName ??
                                      'Unknown environment'}
                                  </span>
                                </div>
                              </div>
                              {stack.railwayDevServiceID ? (
                                <div className="text-right shrink-0">
                                  <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600">
                                    Dev server
                                  </p>
                                  <p className="font-mono text-xs text-dust-grey-400 mt-0.5">
                                    {stack.railwayDevServiceID.slice(0, 8)}...
                                  </p>
                                </div>
                              ) : null}
                            </div>
                          </li>
                        ))}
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
  agent,
  image,
  dockerfile,
  language,
  selected,
  onClick,
}: {
  name: string;
  startDevCommand: string;
  installCommand?: string;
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
          label="start"
          value={startDevCommand}
          selected={selected}
        />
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

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Unexpected error. Please try again.';
}
