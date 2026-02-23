import { Github, Train } from 'lucide-react';
import { Button } from '@/client/components/ui/button';
import { getRailwayProjectUrl } from '@/client/project-details/helpers';
import type { ProjectDetailProject } from '@/client/project-details/types';

export function ProjectHeader({ project }: { project: ProjectDetailProject }) {
  return (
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
  );
}
