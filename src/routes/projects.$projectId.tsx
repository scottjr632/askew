import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  createRailwayProjectForProject,
  getProjectById,
} from '@/server/server-fns/projects';
import { Link, createFileRoute, useRouter } from '@tanstack/react-router';
import {
  AlertCircle,
  ArrowLeft,
  FolderKanban,
  Github,
  LoaderCircle,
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

    return { project };
  },
  component: ProjectDetailPage,
});

function ProjectDetailPage() {
  const { project } = Route.useLoaderData();
  const router = useRouter();
  const [isCreatingRailwayProject, setIsCreatingRailwayProject] =
    useState(false);
  const [createRailwayError, setCreateRailwayError] = useState<string | null>(
    null,
  );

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

  return (
    <div className="min-h-screen bg-dust-grey-950 text-dust-grey-100">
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
          <section className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-dust-grey-600">
                  Project
                </p>
                <h1 className="text-2xl font-semibold tracking-tight text-dust-grey-100 mt-1">
                  {project.name}
                </h1>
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
                <FieldGroup label="Source">
                  <FieldRow label="GitHub repo">
                    {project.githubRepo ? (
                      <span className="font-mono text-sm text-dust-grey-200">
                        {project.githubRepo}
                      </span>
                    ) : (
                      <span className="text-sm text-dust-grey-600">—</span>
                    )}
                  </FieldRow>
                  <FieldRow label="Askew stack">
                    <span className="text-sm text-dust-grey-200">
                      {project.askewStack ?? '—'}
                    </span>
                  </FieldRow>
                </FieldGroup>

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
                      <span className="font-mono text-sm text-dust-grey-200">
                        {project.railwayProjectID}
                      </span>
                    </FieldRow>
                  ) : (
                    <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-4 py-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-dust-grey-200">
                            Railway project required
                          </p>
                          <p className="text-xs text-dust-grey-500 mt-0.5">
                            A Railway project is needed before you can create a
                            stack.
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
                    </div>
                  )}
                </FieldGroup>

                <div className="px-5 py-3">
                  <span className="text-xs text-dust-grey-600">
                    ID {project.id}
                  </span>
                </div>
              </CardContent>
            </Card>

            {createRailwayError ? (
              <div className="flex items-center gap-2 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300">
                <AlertCircle size={13} className="shrink-0" />
                {createRailwayError}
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
