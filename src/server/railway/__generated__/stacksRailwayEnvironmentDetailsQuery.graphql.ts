/**
 * @generated SignedSource<<b1db98b79b34a556d3f7e1a029f81ae4>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type DeploymentInstanceStatus = "CRASHED" | "CREATED" | "EXITED" | "INITIALIZING" | "REMOVED" | "REMOVING" | "RESTARTING" | "RUNNING" | "SKIPPED" | "STOPPED" | "%future added value";
export type DeploymentStatus = "BUILDING" | "CRASHED" | "DEPLOYING" | "FAILED" | "INITIALIZING" | "NEEDS_APPROVAL" | "QUEUED" | "REMOVED" | "REMOVING" | "SKIPPED" | "SLEEPING" | "SUCCESS" | "WAITING" | "%future added value";
export type stacksRailwayEnvironmentDetailsQuery$variables = {
  environmentId: string;
  projectId: string;
};
export type stacksRailwayEnvironmentDetailsQuery$data = {
  readonly environment: {
    readonly id: string;
    readonly name: string;
    readonly serviceInstances: {
      readonly edges: ReadonlyArray<{
        readonly node: {
          readonly latestDeployment: {
            readonly id: string;
            readonly instances: ReadonlyArray<{
              readonly id: string;
              readonly status: DeploymentInstanceStatus;
            }>;
            readonly status: DeploymentStatus;
          } | null | undefined;
          readonly serviceId: string;
          readonly serviceName: string;
        };
      }>;
    };
  };
};
export type stacksRailwayEnvironmentDetailsQuery = {
  response: stacksRailwayEnvironmentDetailsQuery$data;
  variables: stacksRailwayEnvironmentDetailsQuery$variables;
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
    "name": "projectId"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "environmentId"
  },
  {
    "kind": "Variable",
    "name": "projectId",
    "variableName": "projectId"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v4 = [
  {
    "kind": "Literal",
    "name": "first",
    "value": 100
  }
],
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "serviceId",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "serviceName",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "concreteType": "Deployment",
  "kind": "LinkedField",
  "name": "latestDeployment",
  "plural": false,
  "selections": [
    (v2/*: any*/),
    (v7/*: any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "DeploymentDeploymentInstance",
      "kind": "LinkedField",
      "name": "instances",
      "plural": true,
      "selections": [
        (v2/*: any*/),
        (v7/*: any*/)
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "stacksRailwayEnvironmentDetailsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*: any*/),
        "concreteType": "Environment",
        "kind": "LinkedField",
        "name": "environment",
        "plural": false,
        "selections": [
          (v2/*: any*/),
          (v3/*: any*/),
          {
            "alias": null,
            "args": (v4/*: any*/),
            "concreteType": "EnvironmentServiceInstancesConnection",
            "kind": "LinkedField",
            "name": "serviceInstances",
            "plural": false,
            "selections": [
              {
                "alias": null,
                "args": null,
                "concreteType": "EnvironmentServiceInstancesConnectionEdge",
                "kind": "LinkedField",
                "name": "edges",
                "plural": true,
                "selections": [
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "ServiceInstance",
                    "kind": "LinkedField",
                    "name": "node",
                    "plural": false,
                    "selections": [
                      (v5/*: any*/),
                      (v6/*: any*/),
                      (v8/*: any*/)
                    ],
                    "storageKey": null
                  }
                ],
                "storageKey": null
              }
            ],
            "storageKey": "serviceInstances(first:100)"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksRailwayEnvironmentDetailsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*: any*/),
        "concreteType": "Environment",
        "kind": "LinkedField",
        "name": "environment",
        "plural": false,
        "selections": [
          (v2/*: any*/),
          (v3/*: any*/),
          {
            "alias": null,
            "args": (v4/*: any*/),
            "concreteType": "EnvironmentServiceInstancesConnection",
            "kind": "LinkedField",
            "name": "serviceInstances",
            "plural": false,
            "selections": [
              {
                "alias": null,
                "args": null,
                "concreteType": "EnvironmentServiceInstancesConnectionEdge",
                "kind": "LinkedField",
                "name": "edges",
                "plural": true,
                "selections": [
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "ServiceInstance",
                    "kind": "LinkedField",
                    "name": "node",
                    "plural": false,
                    "selections": [
                      (v5/*: any*/),
                      (v6/*: any*/),
                      (v8/*: any*/),
                      (v2/*: any*/)
                    ],
                    "storageKey": null
                  }
                ],
                "storageKey": null
              }
            ],
            "storageKey": "serviceInstances(first:100)"
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "8b3dee9b06900cc56d06350e7a9548de",
    "id": null,
    "metadata": {},
    "name": "stacksRailwayEnvironmentDetailsQuery",
    "operationKind": "query",
    "text": "query stacksRailwayEnvironmentDetailsQuery(\n  $environmentId: String!\n  $projectId: String!\n) {\n  environment(id: $environmentId, projectId: $projectId) {\n    id\n    name\n    serviceInstances(first: 100) {\n      edges {\n        node {\n          serviceId\n          serviceName\n          latestDeployment {\n            id\n            status\n            instances {\n              id\n              status\n            }\n          }\n          id\n        }\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "6d53b604e2880eeb2ef90f2f5e2e61a1";

export default node;
