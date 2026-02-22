/**
 * @generated SignedSource<<64ed1bd972b56bdf3a1b6498b92443b7>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksRailwayEnvironmentDetailsQuery$variables = {
  environmentId: string;
  projectId: string;
};
export type stacksRailwayEnvironmentDetailsQuery$data = {
  readonly environment: {
    readonly id: string;
    readonly name: string;
    readonly serviceInstances: {
      readonly edges: ReadonlyArray<{
        readonly node: {
          readonly serviceId: string;
          readonly serviceName: string;
        };
      }>;
    };
  };
};
export type stacksRailwayEnvironmentDetailsQuery = {
  response: stacksRailwayEnvironmentDetailsQuery$data;
  variables: stacksRailwayEnvironmentDetailsQuery$variables;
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
        name: 'projectId',
      },
    ],
    v1 = [
      {
        kind: 'Variable',
        name: 'id',
        variableName: 'environmentId',
      },
      {
        kind: 'Variable',
        name: 'projectId',
        variableName: 'projectId',
      },
    ],
    v2 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'id',
      storageKey: null,
    },
    v3 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'name',
      storageKey: null,
    },
    v4 = [
      {
        kind: 'Literal',
        name: 'first',
        value: 100,
      },
    ],
    v5 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'serviceId',
      storageKey: null,
    },
    v6 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'serviceName',
      storageKey: null,
    };
  return {
    fragment: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'stacksRailwayEnvironmentDetailsQuery',
      selections: [
        {
          alias: null,
          args: v1 /*: any*/,
          concreteType: 'Environment',
          kind: 'LinkedField',
          name: 'environment',
          plural: false,
          selections: [
            v2 /*: any*/,
            v3 /*: any*/,
            {
              alias: null,
              args: v4 /*: any*/,
              concreteType: 'EnvironmentServiceInstancesConnection',
              kind: 'LinkedField',
              name: 'serviceInstances',
              plural: false,
              selections: [
                {
                  alias: null,
                  args: null,
                  concreteType: 'EnvironmentServiceInstancesConnectionEdge',
                  kind: 'LinkedField',
                  name: 'edges',
                  plural: true,
                  selections: [
                    {
                      alias: null,
                      args: null,
                      concreteType: 'ServiceInstance',
                      kind: 'LinkedField',
                      name: 'node',
                      plural: false,
                      selections: [v5 /*: any*/, v6 /*: any*/],
                      storageKey: null,
                    },
                  ],
                  storageKey: null,
                },
              ],
              storageKey: 'serviceInstances(first:100)',
            },
          ],
          storageKey: null,
        },
      ],
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'stacksRailwayEnvironmentDetailsQuery',
      selections: [
        {
          alias: null,
          args: v1 /*: any*/,
          concreteType: 'Environment',
          kind: 'LinkedField',
          name: 'environment',
          plural: false,
          selections: [
            v2 /*: any*/,
            v3 /*: any*/,
            {
              alias: null,
              args: v4 /*: any*/,
              concreteType: 'EnvironmentServiceInstancesConnection',
              kind: 'LinkedField',
              name: 'serviceInstances',
              plural: false,
              selections: [
                {
                  alias: null,
                  args: null,
                  concreteType: 'EnvironmentServiceInstancesConnectionEdge',
                  kind: 'LinkedField',
                  name: 'edges',
                  plural: true,
                  selections: [
                    {
                      alias: null,
                      args: null,
                      concreteType: 'ServiceInstance',
                      kind: 'LinkedField',
                      name: 'node',
                      plural: false,
                      selections: [v5 /*: any*/, v6 /*: any*/, v2 /*: any*/],
                      storageKey: null,
                    },
                  ],
                  storageKey: null,
                },
              ],
              storageKey: 'serviceInstances(first:100)',
            },
          ],
          storageKey: null,
        },
      ],
    },
    params: {
      cacheID: 'daff52287fa0e820b7fb133ad5a4bc15',
      id: null,
      metadata: {},
      name: 'stacksRailwayEnvironmentDetailsQuery',
      operationKind: 'query',
      text: 'query stacksRailwayEnvironmentDetailsQuery(\n  $environmentId: String!\n  $projectId: String!\n) {\n  environment(id: $environmentId, projectId: $projectId) {\n    id\n    name\n    serviceInstances(first: 100) {\n      edges {\n        node {\n          serviceId\n          serviceName\n          id\n        }\n      }\n    }\n  }\n}\n',
    },
  };
})();

(node as any).hash = '77863aafa9d3b2e3125203c51232e48f';

export default node;
