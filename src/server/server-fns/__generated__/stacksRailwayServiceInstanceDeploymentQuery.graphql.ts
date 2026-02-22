/**
 * @generated SignedSource<<5d36743865d632b9ddc65a22a5bfe2ff>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type DeploymentStatus = "BUILDING" | "CRASHED" | "DEPLOYING" | "FAILED" | "INITIALIZING" | "NEEDS_APPROVAL" | "QUEUED" | "REMOVED" | "REMOVING" | "SKIPPED" | "SLEEPING" | "SUCCESS" | "WAITING" | "%future added value";
export type stacksRailwayServiceInstanceDeploymentQuery$variables = {
  environmentId: string;
  serviceId: string;
};
export type stacksRailwayServiceInstanceDeploymentQuery$data = {
  readonly serviceInstance: {
    readonly id: string;
    readonly latestDeployment: {
      readonly id: string;
      readonly status: DeploymentStatus;
    } | null | undefined;
  };
};
export type stacksRailwayServiceInstanceDeploymentQuery = {
  response: stacksRailwayServiceInstanceDeploymentQuery$data;
  variables: stacksRailwayServiceInstanceDeploymentQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "environmentId"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "serviceId"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "environmentId",
        "variableName": "environmentId"
      },
      {
        "kind": "Variable",
        "name": "serviceId",
        "variableName": "serviceId"
      }
    ],
    "concreteType": "ServiceInstance",
    "kind": "LinkedField",
    "name": "serviceInstance",
    "plural": false,
    "selections": [
      (v1/*: any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "Deployment",
        "kind": "LinkedField",
        "name": "latestDeployment",
        "plural": false,
        "selections": [
          (v1/*: any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "status",
            "storageKey": null
          }
        ],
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
    "name": "stacksRailwayServiceInstanceDeploymentQuery",
    "selections": (v2/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksRailwayServiceInstanceDeploymentQuery",
    "selections": (v2/*: any*/)
  },
  "params": {
    "cacheID": "f58fcd073543b9e7af86d7b6723d6df1",
    "id": null,
    "metadata": {},
    "name": "stacksRailwayServiceInstanceDeploymentQuery",
    "operationKind": "query",
    "text": "query stacksRailwayServiceInstanceDeploymentQuery(\n  $environmentId: String!\n  $serviceId: String!\n) {\n  serviceInstance(environmentId: $environmentId, serviceId: $serviceId) {\n    id\n    latestDeployment {\n      id\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "0f3124a45787f35f665f23d738ded167";

export default node;
