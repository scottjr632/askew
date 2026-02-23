/**
 * @generated SignedSource<<5d12bc6efe894ac67981a9ff46ef72a8>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type DeploymentInstanceStatus = "CRASHED" | "CREATED" | "EXITED" | "INITIALIZING" | "REMOVED" | "REMOVING" | "RESTARTING" | "RUNNING" | "SKIPPED" | "STOPPED" | "%future added value";
export type DeploymentStatus = "BUILDING" | "CRASHED" | "DEPLOYING" | "FAILED" | "INITIALIZING" | "NEEDS_APPROVAL" | "QUEUED" | "REMOVED" | "REMOVING" | "SKIPPED" | "SLEEPING" | "SUCCESS" | "WAITING" | "%future added value";
export type ServiceDomainSyncStatus = "ACTIVE" | "CREATING" | "DELETED" | "DELETING" | "UNSPECIFIED" | "UPDATING" | "%future added value";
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
          readonly domains: {
            readonly serviceDomains: ReadonlyArray<{
              readonly domain: string;
              readonly syncStatus: ServiceDomainSyncStatus;
              readonly targetPort: number | null | undefined;
            }>;
          };
          readonly latestDeployment: {
            readonly id: string;
            readonly instances: ReadonlyArray<{
              readonly id: string;
              readonly status: DeploymentInstanceStatus;
            }>;
            readonly status: DeploymentStatus;
            readonly url: string | null | undefined;
          } | null | undefined;
          readonly serviceId: string;
          readonly serviceName: string;
          readonly upstreamUrl: string | null | undefined;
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
  "name": "upstreamUrl",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "domain",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "syncStatus",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "targetPort",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "concreteType": "Deployment",
  "kind": "LinkedField",
  "name": "latestDeployment",
  "plural": false,
  "selections": [
    (v2/*: any*/),
    (v11/*: any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "url",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "DeploymentDeploymentInstance",
      "kind": "LinkedField",
      "name": "instances",
      "plural": true,
      "selections": [
        (v2/*: any*/),
        (v11/*: any*/)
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
                      (v7/*: any*/),
                      {
                        "alias": null,
                        "args": null,
                        "concreteType": "AllDomains",
                        "kind": "LinkedField",
                        "name": "domains",
                        "plural": false,
                        "selections": [
                          {
                            "alias": null,
                            "args": null,
                            "concreteType": "ServiceDomain",
                            "kind": "LinkedField",
                            "name": "serviceDomains",
                            "plural": true,
                            "selections": [
                              (v8/*: any*/),
                              (v9/*: any*/),
                              (v10/*: any*/)
                            ],
                            "storageKey": null
                          }
                        ],
                        "storageKey": null
                      },
                      (v12/*: any*/)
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
                      (v7/*: any*/),
                      {
                        "alias": null,
                        "args": null,
                        "concreteType": "AllDomains",
                        "kind": "LinkedField",
                        "name": "domains",
                        "plural": false,
                        "selections": [
                          {
                            "alias": null,
                            "args": null,
                            "concreteType": "ServiceDomain",
                            "kind": "LinkedField",
                            "name": "serviceDomains",
                            "plural": true,
                            "selections": [
                              (v8/*: any*/),
                              (v9/*: any*/),
                              (v10/*: any*/),
                              (v2/*: any*/)
                            ],
                            "storageKey": null
                          }
                        ],
                        "storageKey": null
                      },
                      (v12/*: any*/),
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
    "cacheID": "5e3d57368a8ca874671dc1fdd3196a7c",
    "id": null,
    "metadata": {},
    "name": "stacksRailwayEnvironmentDetailsQuery",
    "operationKind": "query",
    "text": "query stacksRailwayEnvironmentDetailsQuery(\n  $environmentId: String!\n  $projectId: String!\n) {\n  environment(id: $environmentId, projectId: $projectId) {\n    id\n    name\n    serviceInstances(first: 100) {\n      edges {\n        node {\n          serviceId\n          serviceName\n          upstreamUrl\n          domains {\n            serviceDomains {\n              domain\n              syncStatus\n              targetPort\n              id\n            }\n          }\n          latestDeployment {\n            id\n            status\n            url\n            instances {\n              id\n              status\n            }\n          }\n          id\n        }\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "fb4caf3eb42be7756f6206ab315c4bb5";

export default node;
