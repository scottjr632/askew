import { STACK_CREATION_STEPS } from '@/client/project-details/constants';
import type { StackCreationStepId } from '@/client/project-details/constants';
import type {
  StackDomainUrlOverride,
  StackRuntimeStatus,
} from '@/client/project-details/types';

type StackCreatePhase = 'idle' | 'running' | 'failed' | 'success';

export interface ProjectDetailState {
  isCreatingRailwayProject: boolean;
  createRailwayError: string | null;
  stackName: string;
  environmentMode: 'new' | 'existing';
  selectedEnvironmentId: string | undefined;
  selectedDevServiceName: string | undefined;
  isCreatingStack: boolean;
  createStackError: string | null;
  stackCreatePhase: StackCreatePhase;
  failedStackStepId: StackCreationStepId | null;
  runningStackStepIndex: number;
  deletingStackId: number | null;
  shuttingDownStackId: number | null;
  publishingDomainStackId: number | null;
  publicDomainUrlOverrides: Partial<Record<number, StackDomainUrlOverride>>;
  restartingServiceIds: string[];
  shuttingDownServiceIds: string[];
  deleteStackError: string | null;
  isCreateFormOpen: boolean;
  liveStackRuntimeStatuses: StackRuntimeStatus[];
}

type ProjectDetailAction =
  | { type: 'setStackName'; value: string }
  | { type: 'setEnvironmentMode'; value: 'new' | 'existing' }
  | { type: 'setSelectedEnvironmentId'; value: string | undefined }
  | { type: 'setSelectedDevServiceName'; value: string | undefined }
  | { type: 'toggleCreateForm' }
  | { type: 'closeCreateForm' }
  | { type: 'stackRuntimeStatusesUpdated'; statuses: StackRuntimeStatus[] }
  | { type: 'createRailwayProjectStarted' }
  | { type: 'createRailwayProjectFailed'; error: string }
  | { type: 'createRailwayProjectFinished' }
  | { type: 'createStackStarted' }
  | { type: 'createStackProgressUpdated'; runningStepIndex: number }
  | { type: 'createStackSucceeded' }
  | {
      type: 'createStackFailed';
      error: string;
      failedStepId: StackCreationStepId | null;
    }
  | { type: 'createStackFinished' }
  | { type: 'deleteStackStarted'; stackId: number }
  | { type: 'deleteStackFailed'; error: string }
  | { type: 'deleteStackFinished' }
  | { type: 'shutdownAllServicesStarted'; stackId: number }
  | { type: 'shutdownAllServicesFailed'; error: string }
  | { type: 'shutdownAllServicesFinished' }
  | { type: 'createPublicDomainStarted'; stackId: number }
  | {
      type: 'createPublicDomainSucceeded';
      stackId: number;
      opencodeUrl: string | null;
      previewUrl: string | null;
    }
  | { type: 'createPublicDomainFailed'; error: string }
  | { type: 'createPublicDomainFinished' }
  | { type: 'restartServiceStarted'; serviceId: string }
  | { type: 'restartServiceFailed'; error: string }
  | { type: 'restartServiceFinished'; serviceId: string }
  | { type: 'shutdownServiceStarted'; serviceId: string }
  | { type: 'shutdownServiceFailed'; error: string }
  | { type: 'shutdownServiceFinished'; serviceId: string };

const DEFAULT_PROJECT_DETAIL_STATE = {
  isCreatingRailwayProject: false,
  createRailwayError: null,
  environmentMode: 'new',
  isCreatingStack: false,
  createStackError: null,
  stackCreatePhase: 'idle',
  failedStackStepId: null,
  runningStackStepIndex: 0,
  deletingStackId: null,
  shuttingDownStackId: null,
  publishingDomainStackId: null,
  publicDomainUrlOverrides: {},
  restartingServiceIds: [],
  shuttingDownServiceIds: [],
  deleteStackError: null,
  isCreateFormOpen: false,
} satisfies Omit<
  ProjectDetailState,
  | 'stackName'
  | 'selectedEnvironmentId'
  | 'selectedDevServiceName'
  | 'liveStackRuntimeStatuses'
>;

export function createInitialProjectDetailState(input: {
  stackName: string;
  selectedEnvironmentId: string | undefined;
  selectedDevServiceName: string | undefined;
  liveStackRuntimeStatuses: StackRuntimeStatus[];
}): ProjectDetailState {
  return {
    ...DEFAULT_PROJECT_DETAIL_STATE,
    stackName: input.stackName,
    selectedEnvironmentId: input.selectedEnvironmentId,
    selectedDevServiceName: input.selectedDevServiceName,
    liveStackRuntimeStatuses: input.liveStackRuntimeStatuses,
  };
}

export function projectDetailReducer(
  state: ProjectDetailState,
  action: ProjectDetailAction,
): ProjectDetailState {
  switch (action.type) {
    case 'setStackName':
      return {
        ...state,
        stackName: action.value,
      };
    case 'setEnvironmentMode':
      return {
        ...state,
        environmentMode: action.value,
      };
    case 'setSelectedEnvironmentId':
      return {
        ...state,
        selectedEnvironmentId: action.value,
      };
    case 'setSelectedDevServiceName':
      return {
        ...state,
        selectedDevServiceName: action.value,
      };
    case 'toggleCreateForm':
      return {
        ...state,
        isCreateFormOpen: !state.isCreateFormOpen,
      };
    case 'closeCreateForm':
      return {
        ...state,
        isCreateFormOpen: false,
      };
    case 'stackRuntimeStatusesUpdated':
      return {
        ...state,
        liveStackRuntimeStatuses: action.statuses,
      };
    case 'createRailwayProjectStarted':
      return {
        ...state,
        createRailwayError: null,
        isCreatingRailwayProject: true,
      };
    case 'createRailwayProjectFailed':
      return {
        ...state,
        createRailwayError: action.error,
      };
    case 'createRailwayProjectFinished':
      return {
        ...state,
        isCreatingRailwayProject: false,
      };
    case 'createStackStarted':
      return {
        ...state,
        createStackError: null,
        stackCreatePhase: 'running',
        failedStackStepId: null,
        runningStackStepIndex: 0,
        isCreatingStack: true,
      };
    case 'createStackProgressUpdated':
      return {
        ...state,
        runningStackStepIndex: action.runningStepIndex,
      };
    case 'createStackSucceeded':
      return {
        ...state,
        stackCreatePhase: 'success',
        runningStackStepIndex: STACK_CREATION_STEPS.length - 1,
        isCreateFormOpen: false,
      };
    case 'createStackFailed':
      return {
        ...state,
        stackCreatePhase: 'failed',
        failedStackStepId: action.failedStepId,
        createStackError: action.error,
      };
    case 'createStackFinished':
      return {
        ...state,
        isCreatingStack: false,
      };
    case 'deleteStackStarted':
      return {
        ...state,
        deleteStackError: null,
        deletingStackId: action.stackId,
      };
    case 'deleteStackFailed':
      return {
        ...state,
        deleteStackError: action.error,
      };
    case 'deleteStackFinished':
      return {
        ...state,
        deletingStackId: null,
      };
    case 'shutdownAllServicesStarted':
      return {
        ...state,
        deleteStackError: null,
        shuttingDownStackId: action.stackId,
      };
    case 'shutdownAllServicesFailed':
      return {
        ...state,
        deleteStackError: action.error,
      };
    case 'shutdownAllServicesFinished':
      return {
        ...state,
        shuttingDownStackId: null,
      };
    case 'createPublicDomainStarted':
      return {
        ...state,
        deleteStackError: null,
        publishingDomainStackId: action.stackId,
      };
    case 'createPublicDomainSucceeded':
      return {
        ...state,
        publicDomainUrlOverrides: {
          ...state.publicDomainUrlOverrides,
          [action.stackId]: {
            opencodeUrl: action.opencodeUrl,
            previewUrl: action.previewUrl,
          },
        },
      };
    case 'createPublicDomainFailed':
      return {
        ...state,
        deleteStackError: action.error,
      };
    case 'createPublicDomainFinished':
      return {
        ...state,
        publishingDomainStackId: null,
      };
    case 'restartServiceStarted':
      return {
        ...state,
        deleteStackError: null,
        restartingServiceIds: state.restartingServiceIds.includes(
          action.serviceId,
        )
          ? state.restartingServiceIds
          : [...state.restartingServiceIds, action.serviceId],
      };
    case 'restartServiceFailed':
      return {
        ...state,
        deleteStackError: action.error,
      };
    case 'restartServiceFinished':
      return {
        ...state,
        restartingServiceIds: state.restartingServiceIds.filter(
          (serviceId) => serviceId !== action.serviceId,
        ),
      };
    case 'shutdownServiceStarted':
      return {
        ...state,
        deleteStackError: null,
        shuttingDownServiceIds: state.shuttingDownServiceIds.includes(
          action.serviceId,
        )
          ? state.shuttingDownServiceIds
          : [...state.shuttingDownServiceIds, action.serviceId],
      };
    case 'shutdownServiceFailed':
      return {
        ...state,
        deleteStackError: action.error,
      };
    case 'shutdownServiceFinished':
      return {
        ...state,
        shuttingDownServiceIds: state.shuttingDownServiceIds.filter(
          (serviceId) => serviceId !== action.serviceId,
        ),
      };
    default:
      return state;
  }
}
