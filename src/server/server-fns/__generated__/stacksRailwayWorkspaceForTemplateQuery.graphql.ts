/**
 * @generated SignedSource<<80662c8ba5f648b97c6c0035ad9c4891>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksRailwayWorkspaceForTemplateQuery$variables = Record<PropertyKey, never>;
export type stacksRailwayWorkspaceForTemplateQuery$data = {
  readonly me: {
    readonly workspaces: ReadonlyArray<{
      readonly id: string;
    }>;
  };
};
export type stacksRailwayWorkspaceForTemplateQuery = {
  response: stacksRailwayWorkspaceForTemplateQuery$data;
  variables: stacksRailwayWorkspaceForTemplateQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "concreteType": "Workspace",
  "kind": "LinkedField",
  "name": "workspaces",
  "plural": true,
  "selections": [
    (v0/*: any*/)
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "stacksRailwayWorkspaceForTemplateQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "User",
        "kind": "LinkedField",
        "name": "me",
        "plural": false,
        "selections": [
          (v1/*: any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "stacksRailwayWorkspaceForTemplateQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "User",
        "kind": "LinkedField",
        "name": "me",
        "plural": false,
        "selections": [
          (v1/*: any*/),
          (v0/*: any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "8230d438f1d022152c3211eda000ad87",
    "id": null,
    "metadata": {},
    "name": "stacksRailwayWorkspaceForTemplateQuery",
    "operationKind": "query",
    "text": "query stacksRailwayWorkspaceForTemplateQuery {\n  me {\n    workspaces {\n      id\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "27a44cd7ccfdf10e8b0e444c548db01d";

export default node;
