import { getProjects } from '@/server/server-fns/projects';
import ProjectsTable from '@/components/ProjectsTable';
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
              Stacks
            </h1>
            <p className="text-xs text-dust-grey-500 mt-0.5">
              Reusable environment templates for AI agent workspaces
            </p>
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md bg-pine-teal-700 hover:bg-pine-teal-600 text-pine-teal-50 transition-colors font-medium">
            <Plus size={13} />
            New Stack
          </button>
        </div>
        <ProjectsTable projectsPromise={projects} />
      </main>
    </div>
  );
}
