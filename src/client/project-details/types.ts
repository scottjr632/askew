import type { getProjectById } from '@/server/server-fns/projects';
import type {
  getRailwayEnvironmentsForProject,
  getStackPreviewForProject,
  getStackRuntimeStatusesForProject,
  getStacksForProject,
} from '@/server/server-fns/stacks';

export type ProjectDetailProject = NonNullable<
  Awaited<ReturnType<typeof getProjectById>>
>;

export type ProjectDetailStack = Awaited<
  ReturnType<typeof getStacksForProject>
>[number];

export type RailwayEnvironment = Awaited<
  ReturnType<typeof getRailwayEnvironmentsForProject>
>[number];

export type StackPreviewResult = Awaited<
  ReturnType<typeof getStackPreviewForProject>
>;

export type StackPreviewData = Exclude<
  NonNullable<StackPreviewResult>,
  {
    error: string;
  }
>;

export type StackRuntimeStatus = Awaited<
  ReturnType<typeof getStackRuntimeStatusesForProject>
>[number];

export interface StackDomainUrlOverride {
  opencodeUrl?: string | null;
  previewUrl?: string | null;
}
