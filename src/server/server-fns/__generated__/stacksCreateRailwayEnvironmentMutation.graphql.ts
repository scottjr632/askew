/**
 * @generated SignedSource<<65fd6d0f895dbf6f87a459582c92e407>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type EnvironmentCreateInput = {
  applyChangesInBackground?: boolean | null | undefined;
  ephemeral?: boolean | null | undefined;
  name: string;
  projectId: string;
  skipInitialDeploys?: boolean | null | undefined;
  sourceEnvironmentId?: string | null | undefined;
  stageInitialChanges?: boolean | null | undefined;
};
export type stacksCreateRailwayEnvironmentMutation$variables = {
  input: EnvironmentCreateInput;
};
export type stacksCreateRailwayEnvironmentMutation$data = {
  readonly environmentCreate: {
    readonly id: string;
    readonly name: string;
  };
};
export type stacksCreateRailwayEnvironmentMutation = {
  response: stacksCreateRailwayEnvironmentMutation$data;
  variables: stacksCreateRailwayEnvironmentMutation$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'input',
      },
    ],
    v1 = [
      {
        alias: null,
        args: [
          {
            kind: 'Variable',
            name: 'input',
            variableName: 'input',
          },
        ],
        concreteType: 'Environment',
        kind: 'LinkedField',
        name: 'environmentCreate',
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
    ];
  return {
    fragment: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'stacksCreateRailwayEnvironmentMutation',
      selections: v1 /*: any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'stacksCreateRailwayEnvironmentMutation',
      selections: v1 /*: any*/,
    },
    params: {
      cacheID: '184cb7ec85a1eb34f10f5c585a0f3767',
      id: null,
      metadata: {},
      name: 'stacksCreateRailwayEnvironmentMutation',
      operationKind: 'mutation',
      text: 'mutation stacksCreateRailwayEnvironmentMutation(\n  $input: EnvironmentCreateInput!\n) {\n  environmentCreate(input: $input) {\n    id\n    name\n  }\n}\n',
    },
  };
})();

(node as any).hash = '909ee99819f0d36c2f454068d81e2682';

export default node;
