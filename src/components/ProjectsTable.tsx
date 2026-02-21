import type { getProjects } from '@/server/server-fns/projects';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Await, useNavigate } from '@tanstack/react-router';
import { ChevronRight, Circle, Plus } from 'lucide-react';

type ProjectsPromise = ReturnType<typeof getProjects>;
type Project = Awaited<ProjectsPromise>[number];

export default function ProjectsTable({
  projectsPromise,
  onCreateProjectClick,
}: {
  projectsPromise: ProjectsPromise;
  onCreateProjectClick?: () => void;
}) {
  return (
    <Await promise={projectsPromise} fallback={<ProjectsTableSkeleton />}>
      {(projects) =>
        projects.length === 0 ? (
          <EmptyState onCreateProjectClick={onCreateProjectClick} />
        ) : (
          <>
            <ProjectsGrid projects={projects} />
            <p className="text-xs text-dust-grey-700 mt-6">
              {projects.length} project{projects.length !== 1 ? 's' : ''}
            </p>
          </>
        )
      }
    </Await>
  );
}

function ProjectsGrid({ projects }: { projects: Project[] }) {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="p-0">
        <Table>
          <ProjectsTableHeader />
          <TableBody className="[&_tr:last-child]:border-0">
            {projects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function ProjectsTableSkeleton() {
  const rowWidths = ['w-40', 'w-36', 'w-28', 'w-24'];

  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="p-0">
        <Table>
          <ProjectsTableHeader />
          <TableBody>
            {rowWidths.map((nameWidth, index) => (
              <TableRow
                key={`${nameWidth}-${index}`}
                className="border-dust-grey-800 hover:bg-transparent"
              >
                <TableCell className="px-4 py-3.5">
                  <Skeleton
                    className={`h-3 rounded bg-dust-grey-800/90 ${nameWidth}`}
                  />
                </TableCell>
                <TableCell className="hidden md:table-cell px-4 py-3.5 w-72">
                  <Skeleton className="h-3 rounded bg-dust-grey-800/80 w-full" />
                </TableCell>
                <TableCell className="hidden sm:table-cell px-4 py-3.5 w-40">
                  <Skeleton className="h-3 rounded bg-dust-grey-800/80 w-full" />
                </TableCell>
                <TableCell className="hidden lg:table-cell px-4 py-3.5 w-36">
                  <Skeleton className="h-3 rounded bg-dust-grey-800/80 w-full" />
                </TableCell>
                <TableCell className="px-4 py-3.5 w-12">
                  <Skeleton className="h-4 w-4 rounded-sm bg-dust-grey-800/80 ml-auto" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function ProjectsTableHeader() {
  return (
    <TableHeader className="[&_tr]:border-dust-grey-800">
      <TableRow className="hover:bg-transparent">
        <TableHead className="h-9 px-4 text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
          name
        </TableHead>
        <TableHead className="hidden md:table-cell h-9 w-72 px-4 text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
          github repo
        </TableHead>
        <TableHead className="hidden sm:table-cell h-9 w-40 px-4 text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
          askew stack
        </TableHead>
        <TableHead className="hidden lg:table-cell h-9 w-36 px-4 text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
          dev service
        </TableHead>
        <TableHead className="h-9 w-12 px-4" />
      </TableRow>
    </TableHeader>
  );
}

function ProjectRow({ project }: { project: Project }) {
  const navigate = useNavigate();

  function openProject() {
    void navigate({
      to: '/projects/$projectId',
      params: {
        projectId: String(project.id),
      },
    });
  }

  return (
    <TableRow
      className="group border-dust-grey-800 cursor-pointer hover:bg-dust-grey-900/80"
      onClick={openProject}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openProject();
        }
      }}
      tabIndex={0}
    >
      <TableCell className="px-4 py-3.5">
        <span className="text-sm font-semibold text-dust-grey-100 truncate block">
          {project.name}
        </span>
      </TableCell>

      <TableCell className="hidden md:table-cell px-4 py-3.5 w-72">
        <span className="text-xs text-dust-grey-500 font-mono truncate block">
          {project.githubRepo ?? '—'}
        </span>
      </TableCell>

      <TableCell className="hidden sm:table-cell px-4 py-3.5 w-40">
        <span className="text-xs text-dust-grey-500 truncate block">
          {project.askewStack ?? '—'}
        </span>
      </TableCell>

      <TableCell className="hidden lg:table-cell px-4 py-3.5 w-36">
        <span className="text-xs text-dust-grey-500 font-mono truncate block">
          {project.devService ?? '—'}
        </span>
      </TableCell>

      <TableCell className="px-4 py-3.5 w-12">
        <ChevronRight
          size={14}
          className="ml-auto text-dust-grey-700 group-hover:text-dust-grey-500 transition-colors flex-shrink-0"
        />
      </TableCell>
    </TableRow>
  );
}

function EmptyState({
  onCreateProjectClick,
}: {
  onCreateProjectClick?: () => void;
}) {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-12 h-12 rounded-xl bg-dust-grey-900 border border-dust-grey-800 flex items-center justify-center mb-4">
          <Circle size={20} className="text-dust-grey-700" />
        </div>
        <p className="text-sm font-medium text-dust-grey-400 mb-1">
          No projects yet
        </p>
        <p className="text-xs text-dust-grey-600 max-w-xs">
          Create a project from a GitHub repo to detect its Askew stack and dev
          service.
        </p>
        <Button
          variant="primary"
          size="sm"
          className="mt-5"
          onClick={onCreateProjectClick}
        >
          <Plus size={13} />
          Create your first project
        </Button>
      </CardContent>
    </Card>
  );
}
