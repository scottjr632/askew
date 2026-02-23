/**
 * @generated SignedSource<<f2d2e741e96c41d34c758cec0aaaedf7>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksRestartRailwayDeploymentMutation$variables = {
  deploymentId: string;
};
export type stacksRestartRailwayDeploymentMutation$data = {
  readonly deploymentRestart: boolean;
};
export type stacksRestartRailwayDeploymentMutation = {
  response: stacksRestartRailwayDeploymentMutation$data;
  variables: stacksRestartRailwayDeploymentMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "deploymentId"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "id",
        "variableName": "deploymentId"
      }
    ],
    "kind": "ScalarField",
    "name": "deploymentRestart",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "stacksRestartRailwayDeploymentMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksRestartRailwayDeploymentMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "bcc4bbfd5b2da6b294ec9f9082e8a421",
    "id": null,
    "metadata": {},
    "name": "stacksRestartRailwayDeploymentMutation",
    "operationKind": "mutation",
    "text": "mutation stacksRestartRailwayDeploymentMutation(\n  $deploymentId: String!\n) {\n  deploymentRestart(id: $deploymentId)\n}\n"
  }
};
})();

(node as any).hash = "22763f5e182b0b601a1f377adb6b356c";

export default node;
