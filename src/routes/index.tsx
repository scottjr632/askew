import { useState } from 'react';
import { getProjects } from '@/server/server-fns/projects';
import CreateProjectPanel from '@/client/components/CreateProjectPanel';
import ProjectsTable from '@/client/components/ProjectsTable';
import { Button } from '@/client/components/ui/button';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

export const Route = createFileRoute('/')({
  loader: async () => {
    const projects = getProjects();
    return { projects };
  },
  component: ProjectsPage,
});

function ProjectsPage() {
  const router = useRouter();

  const { projects } = Route.useLoaderData();
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);

  async function onProjectCreated() {
    await router.invalidate();
  }

  return (
    <div>
      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-lg font-semibold text-dust-grey-100 tracking-tight">
              Projects
            </h1>
          </div>
          <Button
            size="xs"
            variant="primary"
            onClick={() => setIsCreatePanelOpen(true)}
          >
            <Plus size={13} />
            New Project
          </Button>
        </div>
        <CreateProjectPanel
          open={isCreatePanelOpen}
          onOpenChange={setIsCreatePanelOpen}
          onProjectCreated={onProjectCreated}
        />
        <ProjectsTable
          projectsPromise={projects}
          onCreateProjectClick={() => setIsCreatePanelOpen(true)}
        />
      </main>
    </div>
  );
}
