/**
 * @generated SignedSource<<ac40ccbf7cf4f9b0cd16b20779dc266b>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type TemplateDeployV2Input = {
  environmentId?: string | null | undefined;
  projectId?: string | null | undefined;
  serializedConfig: any;
  templateId: string;
  workspaceId?: string | null | undefined;
};
export type stacksTemplateDeployV2Mutation$variables = {
  input: TemplateDeployV2Input;
};
export type stacksTemplateDeployV2Mutation$data = {
  readonly templateDeployV2: {
    readonly projectId: string;
    readonly workflowId: string | null | undefined;
  };
};
export type stacksTemplateDeployV2Mutation = {
  response: stacksTemplateDeployV2Mutation$data;
  variables: stacksTemplateDeployV2Mutation$variables;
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
    "concreteType": "TemplateDeployPayload",
    "kind": "LinkedField",
    "name": "templateDeployV2",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "projectId",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "workflowId",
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
    "name": "stacksTemplateDeployV2Mutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "stacksTemplateDeployV2Mutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "4fa9a5a3fc247467390dde4a0764c37a",
    "id": null,
    "metadata": {},
    "name": "stacksTemplateDeployV2Mutation",
    "operationKind": "mutation",
    "text": "mutation stacksTemplateDeployV2Mutation(\n  $input: TemplateDeployV2Input!\n) {\n  templateDeployV2(input: $input) {\n    projectId\n    workflowId\n  }\n}\n"
  }
};
})();

(node as any).hash = "62e5849b8563201b234450fce521e785";

export default node;
