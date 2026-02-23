/**
 * @generated SignedSource<<8fdb7c1bb77160515bce1fc922b33873>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type stacksStopRailwayDeploymentMutation$variables = {
  deploymentId: string;
};
export type stacksStopRailwayDeploymentMutation$data = {
  readonly deploymentStop: boolean;
};
export type stacksStopRailwayDeploymentMutation = {
  response: stacksStopRailwayDeploymentMutation$data;
  variables: stacksStopRailwayDeploymentMutation$variables;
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
    "name": "deploymentStop",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "stacksStopRailwayDeploymentMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksStopRailwayDeploymentMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "7b9b9215cb57d1ca930d32cd622257c7",
    "id": null,
    "metadata": {},
    "name": "stacksStopRailwayDeploymentMutation",
    "operationKind": "mutation",
    "text": "mutation stacksStopRailwayDeploymentMutation(\n  $deploymentId: String!\n) {\n  deploymentStop(id: $deploymentId)\n}\n"
  }
};
})();

(node as any).hash = "832d4085ff195ed8de556b26bb84f3c3";

export default node;
