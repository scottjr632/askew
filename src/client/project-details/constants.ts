export const STACK_CREATION_STEP_IDS = [
  'inspect_config',
  'resolve_environment',
  'create_stack_services',
  'create_dev_server',
  'apply_relationships',
  'persist_stack',
] as const;

export type StackCreationStepId = (typeof STACK_CREATION_STEP_IDS)[number];

export const STACK_CREATION_STEPS: Array<{
  id: StackCreationStepId;
  label: string;
}> = [
  { id: 'inspect_config', label: 'Inspect stack config' },
  { id: 'resolve_environment', label: 'Resolve Railway environment' },
  { id: 'create_stack_services', label: 'Create or reuse stack services' },
  { id: 'create_dev_server', label: 'Create dev server service' },
  { id: 'apply_relationships', label: 'Apply service relationships' },
  { id: 'persist_stack', label: 'Save stack record' },
];
