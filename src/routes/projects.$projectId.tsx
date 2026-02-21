import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getProjectById } from '@/server/server-fns/projects';
import { Link, createFileRoute } from '@tanstack/react-router';
import { ArrowLeft, ExternalLink, FolderKanban } from 'lucide-react';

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
            <div>
              <p className="text-xs uppercase tracking-wider text-dust-grey-600">
                Project
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-dust-grey-100 mt-1">
                {project.name}
              </h1>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ProjectField label="GitHub repo" value={project.githubRepo} />
              <ProjectField label="Askew stack" value={project.askewStack} />
              <ProjectField label="Dev service" value={project.devService} />
              <ProjectField label="Agent" value={project.agent} />
              <ProjectField
                label="Railway project ID"
                value={project.railwayProjectID}
              />
              <ProjectField label="Project ID" value={String(project.id)} />
            </div>

            {project.githubRepo ? (
              <div>
                <Button
                  asChild
                  size="sm"
                  variant="outline-dark"
                >
                  <a
                    href={`https://github.com/${project.githubRepo}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={13} />
                    Open repository
                  </a>
                </Button>
              </div>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}

function ProjectField({ label, value }: { label: string; value?: string | null }) {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardHeader className="px-4 pt-4 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-dust-grey-600">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <p className="text-sm font-medium text-dust-grey-100 break-all">
          {value ?? '—'}
        </p>
      </CardContent>
    </Card>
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
