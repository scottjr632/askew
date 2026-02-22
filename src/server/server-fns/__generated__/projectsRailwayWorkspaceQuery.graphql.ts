/**
 * @generated SignedSource<<7bca1447b7706d924fa7975fb8cb221a>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type projectsRailwayWorkspaceQuery$variables = Record<
  PropertyKey,
  never
>;
export type projectsRailwayWorkspaceQuery$data = {
  readonly me: {
    readonly workspaces: ReadonlyArray<{
      readonly id: string;
    }>;
  };
};
export type projectsRailwayWorkspaceQuery = {
  response: projectsRailwayWorkspaceQuery$data;
  variables: projectsRailwayWorkspaceQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'id',
      storageKey: null,
    },
    v1 = {
      alias: null,
      args: null,
      concreteType: 'Workspace',
      kind: 'LinkedField',
      name: 'workspaces',
      plural: true,
      selections: [v0 /*: any*/],
      storageKey: null,
    };
  return {
    fragment: {
      argumentDefinitions: [],
      kind: 'Fragment',
      metadata: null,
      name: 'projectsRailwayWorkspaceQuery',
      selections: [
        {
          alias: null,
          args: null,
          concreteType: 'User',
          kind: 'LinkedField',
          name: 'me',
          plural: false,
          selections: [v1 /*: any*/],
          storageKey: null,
        },
      ],
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [],
      kind: 'Operation',
      name: 'projectsRailwayWorkspaceQuery',
      selections: [
        {
          alias: null,
          args: null,
          concreteType: 'User',
          kind: 'LinkedField',
          name: 'me',
          plural: false,
          selections: [v1 /*: any*/, v0 /*: any*/],
          storageKey: null,
        },
      ],
    },
    params: {
      cacheID: 'a047c89d81d0cb936e2f18ecf5cae29c',
      id: null,
      metadata: {},
      name: 'projectsRailwayWorkspaceQuery',
      operationKind: 'query',
      text: 'query projectsRailwayWorkspaceQuery {\n  me {\n    workspaces {\n      id\n    }\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'cfb69c915e4e5adf3163e1655300a595';

export default node;
