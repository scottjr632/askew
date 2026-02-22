/**
 * @generated SignedSource<<53e8dd7e401aebf7c55f203b9f506d85>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type ServiceCreateInput = {
  branch?: string | null | undefined;
  environmentId?: string | null | undefined;
  icon?: string | null | undefined;
  name?: string | null | undefined;
  projectId: string;
  registryCredentials?: RegistryCredentialsInput | null | undefined;
  source?: ServiceSourceInput | null | undefined;
  templateId?: string | null | undefined;
  templateServiceId?: string | null | undefined;
  variables?: any | null | undefined;
};
export type RegistryCredentialsInput = {
  password: string;
  username: string;
};
export type ServiceSourceInput = {
  image?: string | null | undefined;
  repo?: string | null | undefined;
};
export type stacksCreateRailwayServiceMutation$variables = {
  input: ServiceCreateInput;
};
export type stacksCreateRailwayServiceMutation$data = {
  readonly serviceCreate: {
    readonly id: string;
    readonly name: string;
  };
};
export type stacksCreateRailwayServiceMutation = {
  response: stacksCreateRailwayServiceMutation$data;
  variables: stacksCreateRailwayServiceMutation$variables;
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
        concreteType: 'Service',
        kind: 'LinkedField',
        name: 'serviceCreate',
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
      name: 'stacksCreateRailwayServiceMutation',
      selections: v1 /*: any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'stacksCreateRailwayServiceMutation',
      selections: v1 /*: any*/,
    },
    params: {
      cacheID: '15715f0b5b4ab364e179dea9093ac6da',
      id: null,
      metadata: {},
      name: 'stacksCreateRailwayServiceMutation',
      operationKind: 'mutation',
      text: 'mutation stacksCreateRailwayServiceMutation(\n  $input: ServiceCreateInput!\n) {\n  serviceCreate(input: $input) {\n    id\n    name\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'a326b5aeba6623e1816914257bad9973';

export default node;
