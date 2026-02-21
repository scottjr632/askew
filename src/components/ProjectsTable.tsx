import type { getProjects } from '@/server/server-fns/projects';
import { Await } from '@tanstack/react-router';
import { ChevronRight, Circle, Plus } from 'lucide-react';

type ProjectsPromise = ReturnType<typeof getProjects>;
type Project = Awaited<ProjectsPromise>[number];

export default function ProjectsTable({
  projectsPromise,
}: {
  projectsPromise: ProjectsPromise;
}) {
  return (
    <Await
      promise={projectsPromise}
      fallback={<ProjectsTableSkeleton />}
    >
      {(projects) => (
        <>
          {projects.length > 0 && <TableHeader />}

          <div className="flex flex-col gap-2">
            {projects.length === 0 ? (
              <EmptyState />
            ) : (
              projects.map((project) => (
                <ProjectRow key={project.id} project={project} />
              ))
            )}
          </div>

          {projects.length > 0 && (
            <p className="text-xs text-dust-grey-700 mt-6">
              {projects.length} project{projects.length !== 1 ? 's' : ''}
            </p>
          )}
        </>
      )}
    </Await>
  );
}

function ProjectsTableSkeleton() {
  const rowWidths = ['w-40', 'w-32', 'w-44', 'w-36'];

  return (
    <>
      <TableHeader />
      <div className="flex flex-col gap-2">
        {rowWidths.map((nameWidth, index) => (
          <div
            key={`${nameWidth}-${index}`}
            className="flex items-center gap-4 px-4 py-3.5 rounded-lg border border-dust-grey-800 bg-dust-grey-900/40"
          >
            <div className="flex-1 min-w-0">
              <div
                className={`h-3 rounded bg-dust-grey-800/90 animate-pulse ${nameWidth}`}
              />
            </div>

            <div className="hidden sm:block w-56 flex-shrink-0">
              <div className="h-3 rounded bg-dust-grey-800/80 animate-pulse w-full" />
            </div>

            <div className="w-4 h-4 rounded-sm bg-dust-grey-800/80 animate-pulse flex-shrink-0" />
          </div>
        ))}
      </div>
    </>
  );
}

function TableHeader() {
  return (
    <div className="flex items-center gap-4 px-4 mb-2">
      <div className="flex-1">
        <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
          name
        </span>
      </div>
      <div className="hidden sm:block w-56">
        <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
          railway project id
        </span>
      </div>
      <div className="w-4" />
    </div>
  );
}

function ProjectRow({ project }: { project: Project }) {
  return (
    <div className="group flex items-center gap-4 px-4 py-3.5 rounded-lg border border-dust-grey-800 bg-dust-grey-900/40 hover:bg-dust-grey-900/80 hover:border-dust-grey-700 transition-all cursor-pointer">
      <div className="flex-1 min-w-0">
        <span className="text-sm font-semibold text-dust-grey-100 truncate block">
          {project.name}
        </span>
      </div>

      <div className="hidden sm:block w-56 flex-shrink-0">
        <span className="text-xs text-dust-grey-500 font-mono truncate block">
          {project.railwayProjectID}
        </span>
      </div>

      <ChevronRight
        size={14}
        className="text-dust-grey-700 group-hover:text-dust-grey-500 transition-colors flex-shrink-0"
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-12 h-12 rounded-xl bg-dust-grey-900 border border-dust-grey-800 flex items-center justify-center mb-4">
        <Circle size={20} className="text-dust-grey-700" />
      </div>
      <p className="text-sm font-medium text-dust-grey-400 mb-1">
        No projects yet
      </p>
      <p className="text-xs text-dust-grey-600 max-w-xs">
        Create a project to connect a Railway project ID to Askew.
      </p>
      <button className="mt-5 flex items-center gap-1.5 px-4 py-2 text-xs rounded-lg bg-pine-teal-700 hover:bg-pine-teal-600 text-pine-teal-50 transition-colors font-medium">
        <Plus size={13} />
        Create your first project
      </button>
    </div>
  );
}
