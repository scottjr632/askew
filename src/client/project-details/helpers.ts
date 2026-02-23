import { STACK_CREATION_STEP_IDS } from '@/client/project-details/constants';
import type { StackCreationStepId } from '@/client/project-details/constants';

export function getRailwayProjectUrl(projectId: string) {
  return `https://railway.com/project/${projectId}`;
}

export function getRailwayEnvironmentUrl(
  projectId: string,
  environmentId: string,
) {
  return `${getRailwayProjectUrl(projectId)}?environmentId=${environmentId}`;
}

export function extractStackStepId(message: string): StackCreationStepId | null {
  const matched = message.match(/\[stack-step:([a-z_]+)\]/);
  const candidate = matched?.[1];
  if (!candidate) {
    return null;
  }

  if (isStackCreationStepId(candidate)) {
    return candidate;
  }

  return null;
}

export function stripStackStepPrefix(message: string) {
  return message.replace(/\[stack-step:[a-z_]+\]\s*/g, '');
}

function isStackCreationStepId(value: string): value is StackCreationStepId {
  return STACK_CREATION_STEP_IDS.some((stepId) => stepId === value);
}
