/**
 * @generated SignedSource<<bd2a655f7957f99c5e952077cba37fcf>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type ServiceDomainSyncStatus = "ACTIVE" | "CREATING" | "DELETED" | "DELETING" | "UNSPECIFIED" | "UPDATING" | "%future added value";
export type ServiceDomainCreateInput = {
  environmentId: string;
  serviceId: string;
  targetPort?: number | null | undefined;
};
export type stacksServiceDomainCreateMutation$variables = {
  input: ServiceDomainCreateInput;
};
export type stacksServiceDomainCreateMutation$data = {
  readonly serviceDomainCreate: {
    readonly domain: string;
    readonly environmentId: string;
    readonly id: string;
    readonly serviceId: string;
    readonly syncStatus: ServiceDomainSyncStatus;
    readonly targetPort: number | null | undefined;
  };
};
export type stacksServiceDomainCreateMutation = {
  response: stacksServiceDomainCreateMutation$data;
  variables: stacksServiceDomainCreateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "ServiceDomain",
    "kind": "LinkedField",
    "name": "serviceDomainCreate",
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
        "name": "domain",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "syncStatus",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "serviceId",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "environmentId",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "targetPort",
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
    "name": "stacksServiceDomainCreateMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksServiceDomainCreateMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "e19cb11aa8e98f8d6ad98cbd3470faa2",
    "id": null,
    "metadata": {},
    "name": "stacksServiceDomainCreateMutation",
    "operationKind": "mutation",
    "text": "mutation stacksServiceDomainCreateMutation(\n  $input: ServiceDomainCreateInput!\n) {\n  serviceDomainCreate(input: $input) {\n    id\n    domain\n    syncStatus\n    serviceId\n    environmentId\n    targetPort\n  }\n}\n"
  }
};
})();

(node as any).hash = "1c66d796e3eaaec3d56038bb0bfbfc79";

export default node;
