/**
 * @generated SignedSource<<3e08d773b31e7a8a38f4b7a798c162ec>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type PublicRuntime =
  | 'LEGACY'
  | 'UNSPECIFIED'
  | 'V2'
  | '%future added value';
export type ProjectCreateInput = {
  defaultEnvironmentName?: string | null | undefined;
  description?: string | null | undefined;
  isMonorepo?: boolean | null | undefined;
  isPublic?: boolean | null | undefined;
  name?: string | null | undefined;
  prDeploys?: boolean | null | undefined;
  repo?: ProjectCreateRepo | null | undefined;
  runtime?: PublicRuntime | null | undefined;
  workspaceId?: string | null | undefined;
};
export type ProjectCreateRepo = {
  branch: string;
  fullRepoName: string;
};
export type projectsCreateRailwayProjectMutation$variables = {
  input: ProjectCreateInput;
};
export type projectsCreateRailwayProjectMutation$data = {
  readonly projectCreate: {
    readonly id: string;
  };
};
export type projectsCreateRailwayProjectMutation = {
  response: projectsCreateRailwayProjectMutation$data;
  variables: projectsCreateRailwayProjectMutation$variables;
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
        concreteType: 'Project',
        kind: 'LinkedField',
        name: 'projectCreate',
        plural: false,
        selections: [
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'id',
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
      name: 'projectsCreateRailwayProjectMutation',
      selections: v1 /*: any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*: any*/,
      kind: 'Operation',
      name: 'projectsCreateRailwayProjectMutation',
      selections: v1 /*: any*/,
    },
    params: {
      cacheID: '55e3a65a65c71295b8c0fef119df9530',
      id: null,
      metadata: {},
      name: 'projectsCreateRailwayProjectMutation',
      operationKind: 'mutation',
      text: 'mutation projectsCreateRailwayProjectMutation(\n  $input: ProjectCreateInput!\n) {\n  projectCreate(input: $input) {\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'dc19231c523ae3cde4dbe1a0d01144eb';

export default node;
