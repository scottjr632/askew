/**
 * @generated SignedSource<<1abca0eeb16535e8504d61696792bf15>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksDeleteRailwayEnvironmentMutation$variables = {
  id: string;
};
export type stacksDeleteRailwayEnvironmentMutation$data = {
  readonly environmentDelete: boolean;
};
export type stacksDeleteRailwayEnvironmentMutation = {
  response: stacksDeleteRailwayEnvironmentMutation$data;
  variables: stacksDeleteRailwayEnvironmentMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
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
        "name": "id",
        "variableName": "id"
      }
    ],
    "kind": "ScalarField",
    "name": "environmentDelete",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "stacksDeleteRailwayEnvironmentMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksDeleteRailwayEnvironmentMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "410bbf6ac9a37ef0cc0419daff973827",
    "id": null,
    "metadata": {},
    "name": "stacksDeleteRailwayEnvironmentMutation",
    "operationKind": "mutation",
    "text": "mutation stacksDeleteRailwayEnvironmentMutation(\n  $id: String!\n) {\n  environmentDelete(id: $id)\n}\n"
  }
};
})();

(node as any).hash = "a7d9e04b348a116e8c40bd24f676cd81";

export default node;
