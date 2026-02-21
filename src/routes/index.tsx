import { getProjects } from '@/server/server-fns/projects';
import ProjectsTable from '@/components/ProjectsTable';
import { Button } from '@/components/ui/button';
import { createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

export const Route = createFileRoute('/')({
  loader: async () => {
    const projects = getProjects();
    return { projects };
  },
  component: StacksPage,
});

function StacksPage() {
  const { projects } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-dust-grey-950 text-dust-grey-100">
      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-lg font-semibold text-dust-grey-100 tracking-tight">
              Projects
            </h1>
          </div>
          <Button size="xs" variant="primary">
            <Plus size={13} />
            New Project
          </Button>
        </div>
        <ProjectsTable projectsPromise={projects} />
      </main>
    </div>
  );
}
