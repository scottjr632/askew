import { createFileRoute } from '@tanstack/react-router';
import {
  GitBranch,
  Clock,
  Zap,
  Plus,
  ChevronRight,
  Circle,
} from 'lucide-react';

export const Route = createFileRoute('/')({ component: StacksPage });

type StackStatus = 'ready' | 'provisioning' | 'stopped' | 'failed';

interface Stack {
  id: string;
  name: string;
  repo: string;
  branch: string;
  status: StackStatus;
  lastDeploy: string;
  instances: number;
  ttl: string;
  services: string[];
}

const mockStacks: Stack[] = [
  {
    id: '1',
    name: 'api-platform',
    repo: 'acme/api-platform',
    branch: 'main',
    status: 'ready',
    lastDeploy: '12 min ago',
    instances: 2,
    ttl: '2h',
    services: ['api', 'postgres', 'redis'],
  },
  {
    id: '2',
    name: 'web-frontend',
    repo: 'acme/web-frontend',
    branch: 'main',
    status: 'provisioning',
    lastDeploy: '3 min ago',
    instances: 1,
    ttl: '1h',
    services: ['web'],
  },
  {
    id: '3',
    name: 'data-pipeline',
    repo: 'acme/data-pipeline',
    branch: 'dev',
    status: 'stopped',
    lastDeploy: '2 days ago',
    instances: 0,
    ttl: '4h',
    services: ['worker', 'postgres'],
  },
];

const statusConfig: Record<
  StackStatus,
  { label: string; dot: string; text: string }
> = {
  ready: {
    label: 'ready',
    dot: 'bg-fern-400',
    text: 'text-fern-400',
  },
  provisioning: {
    label: 'provisioning',
    dot: 'bg-dry-sage-400',
    text: 'text-dry-sage-400',
  },
  stopped: {
    label: 'stopped',
    dot: 'bg-dust-grey-600',
    text: 'text-dust-grey-500',
  },
  failed: {
    label: 'failed',
    dot: 'bg-red-500',
    text: 'text-red-400',
  },
};

function StatusBadge({ status }: { status: StackStatus }) {
  const cfg = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${status === 'provisioning' ? 'animate-pulse' : ''}`}
      />
      {cfg.label}
    </span>
  );
}

function StackRow({ stack }: { stack: Stack }) {
  return (
    <div className="group flex items-center gap-4 px-4 py-3.5 rounded-lg border border-dust-grey-800 bg-dust-grey-900/40 hover:bg-dust-grey-900/80 hover:border-dust-grey-700 transition-all cursor-pointer">
      {/* Name + repo */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-dust-grey-100 truncate">
            {stack.name}
          </span>
          <span className="hidden sm:flex items-center gap-1 text-xs text-dust-grey-500">
            <GitBranch size={11} />
            {stack.branch}
          </span>
        </div>
        <p className="text-xs text-dust-grey-500 mt-0.5 truncate">
          {stack.repo}
        </p>
      </div>

      {/* Services */}
      <div className="hidden md:flex items-center gap-1 flex-shrink-0">
        {stack.services.map((s) => (
          <span
            key={s}
            className="px-1.5 py-0.5 text-xs rounded bg-dust-grey-800 text-dust-grey-400 border border-dust-grey-700"
          >
            {s}
          </span>
        ))}
      </div>

      {/* Status */}
      <div className="w-28 flex-shrink-0">
        <StatusBadge status={stack.status} />
      </div>

      {/* Instances */}
      <div className="hidden sm:flex items-center gap-1.5 w-20 flex-shrink-0">
        <Zap size={12} className="text-dust-grey-600" />
        <span className="text-xs text-dust-grey-400">
          {stack.instances} {stack.instances === 1 ? 'instance' : 'instances'}
        </span>
      </div>

      {/* Last deploy */}
      <div className="hidden sm:flex items-center gap-1.5 w-28 flex-shrink-0">
        <Clock size={12} className="text-dust-grey-600" />
        <span className="text-xs text-dust-grey-500">{stack.lastDeploy}</span>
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
        No stacks yet
      </p>
      <p className="text-xs text-dust-grey-600 max-w-xs">
        Create a stack template to define a reusable project environment for
        your AI agents.
      </p>
      <button className="mt-5 flex items-center gap-1.5 px-4 py-2 text-xs rounded-lg bg-pine-teal-700 hover:bg-pine-teal-600 text-pine-teal-50 transition-colors font-medium">
        <Plus size={13} />
        Create your first stack
      </button>
    </div>
  );
}

function StacksPage() {
  const stacks = mockStacks;

  return (
    <div className="min-h-screen bg-dust-grey-950 text-dust-grey-100">
      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Page header */}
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

        {/* Table header */}
        {stacks.length > 0 && (
          <div className="flex items-center gap-4 px-4 mb-2">
            <div className="flex-1">
              <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
                name
              </span>
            </div>
            <div className="hidden md:block w-36">
              <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
                services
              </span>
            </div>
            <div className="w-28">
              <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
                status
              </span>
            </div>
            <div className="hidden sm:block w-20">
              <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
                instances
              </span>
            </div>
            <div className="hidden sm:block w-28">
              <span className="text-xs font-medium text-dust-grey-600 uppercase tracking-wider">
                last deploy
              </span>
            </div>
            <div className="w-4" />
          </div>
        )}

        {/* Stack rows */}
        <div className="flex flex-col gap-2">
          {stacks.length === 0 ? (
            <EmptyState />
          ) : (
            stacks.map((stack) => <StackRow key={stack.id} stack={stack} />)
          )}
        </div>

        {/* Summary footer */}
        {stacks.length > 0 && (
          <p className="text-xs text-dust-grey-700 mt-6">
            {stacks.length} stack{stacks.length !== 1 ? 's' : ''} &middot;{' '}
            {stacks.reduce((acc, s) => acc + s.instances, 0)} active instances
          </p>
        )}
      </main>
    </div>
  );
}
