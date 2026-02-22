/**
 * @generated SignedSource<<142b0a6d448ac7262d003ffcfd81a08d>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type Builder =
  | 'HEROKU'
  | 'NIXPACKS'
  | 'PAKETO'
  | 'RAILPACK'
  | '%future added value';
export type RestartPolicyType =
  | 'ALWAYS'
  | 'NEVER'
  | 'ON_FAILURE'
  | '%future added value';
export type ServiceInstanceUpdateInput = {
  buildCommand?: string | null | undefined;
  builder?: Builder | null | undefined;
  cronSchedule?: string | null | undefined;
  dockerfilePath?: string | null | undefined;
  drainingSeconds?: number | null | undefined;
  healthcheckPath?: string | null | undefined;
  healthcheckTimeout?: number | null | undefined;
  ipv6EgressEnabled?: boolean | null | undefined;
  multiRegionConfig?: any | null | undefined;
  nixpacksPlan?: any | null | undefined;
  numReplicas?: number | null | undefined;
  overlapSeconds?: number | null | undefined;
  preDeployCommand?: ReadonlyArray<string> | null | undefined;
  railwayConfigFile?: string | null | undefined;
  region?: string | null | undefined;
  registryCredentials?: RegistryCredentialsInput | null | undefined;
  restartPolicyMaxRetries?: number | null | undefined;
  restartPolicyType?: RestartPolicyType | null | undefined;
  rootDirectory?: string | null | undefined;
  sleepApplication?: boolean | null | undefined;
  source?: ServiceSourceInput | null | undefined;
  startCommand?: string | null | undefined;
  watchPatterns?: ReadonlyArray<string> | null | undefined;
};
export type RegistryCredentialsInput = {
  password: string;
  username: string;
};
export type ServiceSourceInput = {
  image?: string | null | undefined;
  repo?: string | null | undefined;
};
export type stacksUpdateRailwayServiceInstanceMutation$variables = {
  environmentId: string;
  input: ServiceInstanceUpdateInput;
  serviceId: string;
};
export type stacksUpdateRailwayServiceInstanceMutation$data = {
  readonly serviceInstanceUpdate: boolean;
};
export type stacksUpdateRailwayServiceInstanceMutation = {
  response: stacksUpdateRailwayServiceInstanceMutation$data;
  variables: stacksUpdateRailwayServiceInstanceMutation$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'environmentId',
    },
    v1 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'input',
    },
    v2 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'serviceId',
    },
    v3 = [
      {
        alias: null,
        args: [
          {
            kind: 'Variable',
            name: 'environmentId',
            variableName: 'environmentId',
          },
          {
            kind: 'Variable',
            name: 'input',
            variableName: 'input',
          },
          {
            kind: 'Variable',
            name: 'serviceId',
            variableName: 'serviceId',
          },
        ],
        kind: 'ScalarField',
        name: 'serviceInstanceUpdate',
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: [v0 /*: any*/, v1 /*: any*/, v2 /*: any*/],
      kind: 'Fragment',
      metadata: null,
      name: 'stacksUpdateRailwayServiceInstanceMutation',
      selections: v3 /*: any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [v0 /*: any*/, v2 /*: any*/, v1 /*: any*/],
      kind: 'Operation',
      name: 'stacksUpdateRailwayServiceInstanceMutation',
      selections: v3 /*: any*/,
    },
    params: {
      cacheID: 'ed6d9e77960431729c47e1cd7da489d5',
      id: null,
      metadata: {},
      name: 'stacksUpdateRailwayServiceInstanceMutation',
      operationKind: 'mutation',
      text: 'mutation stacksUpdateRailwayServiceInstanceMutation(\n  $environmentId: String!\n  $serviceId: String!\n  $input: ServiceInstanceUpdateInput!\n) {\n  serviceInstanceUpdate(environmentId: $environmentId, serviceId: $serviceId, input: $input)\n}\n',
    },
  };
})();

(node as any).hash = 'e08e777263d1eaf071c6a5ce4f5d8daf';

export default node;
