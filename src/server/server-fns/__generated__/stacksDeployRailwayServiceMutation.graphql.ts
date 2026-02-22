/**
 * @generated SignedSource<<3b2c9a98a64a3e98464ec9ba2f78e220>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksDeployRailwayServiceMutation$variables = {
  environmentId: string;
  serviceId: string;
};
export type stacksDeployRailwayServiceMutation$data = {
  readonly serviceInstanceDeployV2: string;
};
export type stacksDeployRailwayServiceMutation = {
  response: stacksDeployRailwayServiceMutation$data;
  variables: stacksDeployRailwayServiceMutation$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'environmentId',
      },
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'serviceId',
      },
    ],
    v1 = [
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
            name: 'serviceId',
            variableName: 'serviceId',
          },
        ],
        kind: 'ScalarField',
        name: 'serviceInstanceDeployV2',
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'stacksDeployRailwayServiceMutation',
      selections: v1 /*: any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'stacksDeployRailwayServiceMutation',
      selections: v1 /*: any*/,
    },
    params: {
      cacheID: '4db3978f48f84e3b2668f1d3afce5abc',
      id: null,
      metadata: {},
      name: 'stacksDeployRailwayServiceMutation',
      operationKind: 'mutation',
      text: 'mutation stacksDeployRailwayServiceMutation(\n  $environmentId: String!\n  $serviceId: String!\n) {\n  serviceInstanceDeployV2(environmentId: $environmentId, serviceId: $serviceId)\n}\n',
    },
  };
})();

(node as any).hash = 'fab61581f392c8894c9b1f0dbc830b46';

export default node;
