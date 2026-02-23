/**
 * @generated SignedSource<<7298ae396e82e42db9ea6129fe80b012>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksRailwayTemplateQuery$variables = {
  code?: string | null | undefined;
  id?: string | null | undefined;
};
export type stacksRailwayTemplateQuery$data = {
  readonly template: {
    readonly code: string;
    readonly id: string;
    readonly serializedConfig: any | null | undefined;
  };
};
export type stacksRailwayTemplateQuery = {
  response: stacksRailwayTemplateQuery$data;
  variables: stacksRailwayTemplateQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "code"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "code",
        "variableName": "code"
      },
      {
        "kind": "Variable",
        "name": "id",
        "variableName": "id"
      }
    ],
    "concreteType": "Template",
    "kind": "LinkedField",
    "name": "template",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "code",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "serializedConfig",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "stacksRailwayTemplateQuery",
    "selections": (v1/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksRailwayTemplateQuery",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "645b28e9fa5c5b44a1b5995e74d55979",
    "id": null,
    "metadata": {},
    "name": "stacksRailwayTemplateQuery",
    "operationKind": "query",
    "text": "query stacksRailwayTemplateQuery(\n  $code: String\n  $id: String\n) {\n  template(code: $code, id: $id) {\n    id\n    code\n    serializedConfig\n  }\n}\n"
  }
};
})();

(node as any).hash = "e198b5eed7ab1030742bbd4e6ae0bcdd";

export default node;
