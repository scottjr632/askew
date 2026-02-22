/**
 * @generated SignedSource<<8bef133fd441e8166814392caffabaf1>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type VariableCollectionUpsertInput = {
  environmentId: string;
  projectId: string;
  replace?: boolean | null | undefined;
  serviceId?: string | null | undefined;
  skipDeploys?: boolean | null | undefined;
  variables: any;
};
export type stacksUpsertRailwayServiceVariablesMutation$variables = {
  input: VariableCollectionUpsertInput;
};
export type stacksUpsertRailwayServiceVariablesMutation$data = {
  readonly variableCollectionUpsert: boolean;
};
export type stacksUpsertRailwayServiceVariablesMutation = {
  response: stacksUpsertRailwayServiceVariablesMutation$data;
  variables: stacksUpsertRailwayServiceVariablesMutation$variables;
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
        kind: 'ScalarField',
        name: 'variableCollectionUpsert',
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'stacksUpsertRailwayServiceVariablesMutation',
      selections: v1 /*: any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'stacksUpsertRailwayServiceVariablesMutation',
      selections: v1 /*: any*/,
    },
    params: {
      cacheID: '08b7c5869b4e194bde07c9c12878acea',
      id: null,
      metadata: {},
      name: 'stacksUpsertRailwayServiceVariablesMutation',
      operationKind: 'mutation',
      text: 'mutation stacksUpsertRailwayServiceVariablesMutation(\n  $input: VariableCollectionUpsertInput!\n) {\n  variableCollectionUpsert(input: $input)\n}\n',
    },
  };
})();

(node as any).hash = 'cc5c193524e76362ea91e8ececd7d48c';

export default node;
