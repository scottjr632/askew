/**
 * @generated SignedSource<<5e5b51066290101feb8c5c31df68beb6>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksRailwayEnvironmentsQuery$variables = {
  projectId: string;
};
export type stacksRailwayEnvironmentsQuery$data = {
  readonly environments: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly id: string;
        readonly name: string;
      };
    }>;
  };
};
export type stacksRailwayEnvironmentsQuery = {
  response: stacksRailwayEnvironmentsQuery$data;
  variables: stacksRailwayEnvironmentsQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'projectId',
      },
    ],
    v1 = [
      {
        alias: null,
        args: [
          {
            kind: 'Literal',
            name: 'first',
            value: 100,
          },
          {
            kind: 'Variable',
            name: 'projectId',
            variableName: 'projectId',
          },
        ],
        concreteType: 'QueryEnvironmentsConnection',
        kind: 'LinkedField',
        name: 'environments',
        plural: false,
        selections: [
          {
            alias: null,
            args: null,
            concreteType: 'QueryEnvironmentsConnectionEdge',
            kind: 'LinkedField',
            name: 'edges',
            plural: true,
            selections: [
              {
                alias: null,
                args: null,
                concreteType: 'Environment',
                kind: 'LinkedField',
                name: 'node',
                plural: false,
                selections: [
                  {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'id',
                    storageKey: null,
                  },
                  {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'name',
                    storageKey: null,
                  },
                ],
                storageKey: null,
              },
            ],
            storageKey: null,
          },
        ],
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'stacksRailwayEnvironmentsQuery',
      selections: v1 /*: any*/,
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'stacksRailwayEnvironmentsQuery',
      selections: v1 /*: any*/,
    },
    params: {
      cacheID: '28e045652a9b71bc8ba3a4689d5b3584',
      id: null,
      metadata: {},
      name: 'stacksRailwayEnvironmentsQuery',
      operationKind: 'query',
      text: 'query stacksRailwayEnvironmentsQuery(\n  $projectId: String!\n) {\n  environments(projectId: $projectId, first: 100) {\n    edges {\n      node {\n        id\n        name\n      }\n    }\n  }\n}\n',
    },
  };
})();

(node as any).hash = '681d091a1be92a2d4f565d73bcd366b6';

export default node;
