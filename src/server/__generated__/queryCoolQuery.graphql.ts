/**
 * @generated SignedSource<<d48bee73c2891c23b0d14c41ec6a2759>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import type { ConcreteRequest } from 'relay-runtime';
export type queryCoolQuery$variables = Record<PropertyKey, never>;
export type queryCoolQuery$data = {
  readonly me: {
    readonly email: string;
    readonly name: string | null | undefined;
  };
};
export type queryCoolQuery = {
  response: queryCoolQuery$data;
  variables: queryCoolQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'name',
      storageKey: null,
    },
    v1 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'email',
      storageKey: null,
    };
  return {
    fragment: {
      argumentDefinitions: [],
      kind: 'Fragment',
      metadata: null,
      name: 'queryCoolQuery',
      selections: [
        {
          alias: null,
          args: null,
          concreteType: 'User',
          kind: 'LinkedField',
          name: 'me',
          plural: false,
          selections: [v0 /*: any*/, v1 /*: any*/],
          storageKey: null,
        },
      ],
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [],
      kind: 'Operation',
      name: 'queryCoolQuery',
      selections: [
        {
          alias: null,
          args: null,
          concreteType: 'User',
          kind: 'LinkedField',
          name: 'me',
          plural: false,
          selections: [
            v0 /*: any*/,
            v1 /*: any*/,
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: 'id',
              storageKey: null,
            },
          ],
          storageKey: null,
        },
      ],
    },
    params: {
      cacheID: 'e2817ac6178c3513287d2f17bc2b58e4',
      id: null,
      metadata: {},
      name: 'queryCoolQuery',
      operationKind: 'query',
      text: 'query queryCoolQuery {\n  me {\n    name\n    email\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = '8f2cc55eb818996d42b5c94a024b31be';

export default node;
