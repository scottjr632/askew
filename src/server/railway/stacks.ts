import RelayRuntime from 'relay-runtime';
import { makeRailwayGraphQLRequest } from './railwayGraphql';
import type { stacksCreateRailwayEnvironmentMutation } from './__generated__/stacksCreateRailwayEnvironmentMutation.graphql';
import type {
  stacksCreateRailwayServiceMutation,
  stacksCreateRailwayServiceMutation$variables,
} from './__generated__/stacksCreateRailwayServiceMutation.graphql';
import type { stacksDeployRailwayServiceMutation } from './__generated__/stacksDeployRailwayServiceMutation.graphql';
import type { stacksDeleteRailwayEnvironmentMutation } from './__generated__/stacksDeleteRailwayEnvironmentMutation.graphql';
import type { stacksRestartRailwayDeploymentMutation } from './__generated__/stacksRestartRailwayDeploymentMutation.graphql';
import type { stacksStopRailwayDeploymentMutation } from './__generated__/stacksStopRailwayDeploymentMutation.graphql';
import type { stacksRailwayEnvironmentDetailsQuery } from './__generated__/stacksRailwayEnvironmentDetailsQuery.graphql';
import type { stacksRailwayEnvironmentsQuery } from './__generated__/stacksRailwayEnvironmentsQuery.graphql';
import type { stacksRailwayTemplateQuery } from './__generated__/stacksRailwayTemplateQuery.graphql';
import type { stacksRailwayWorkspaceForTemplateQuery } from './__generated__/stacksRailwayWorkspaceForTemplateQuery.graphql';
import type { stacksServiceDomainCreateMutation } from './__generated__/stacksServiceDomainCreateMutation.graphql';
import type { stacksTemplateDeployV2Mutation } from './__generated__/stacksTemplateDeployV2Mutation.graphql';
import type {
  stacksUpsertRailwayServiceVariablesMutation,
  stacksUpsertRailwayServiceVariablesMutation$variables,
} from './__generated__/stacksUpsertRailwayServiceVariablesMutation.graphql';
import type { stacksUpdateRailwayServiceInstanceMutation } from './__generated__/stacksUpdateRailwayServiceInstanceMutation.graphql';
import { nullthrows } from '@/lib/utils/nullthrows';

const { graphql } = RelayRuntime;

const stacksDeleteRailwayEnvironment = graphql`
  mutation stacksDeleteRailwayEnvironmentMutation($id: String!) {
    environmentDelete(id: $id)
  }
`;

const stacksRailwayEnvironments = graphql`
  query stacksRailwayEnvironmentsQuery($projectId: String!) {
    environments(projectId: $projectId, first: 100) {
      edges {
        node {
          id
          name
        }
      }
    }
  }
`;

const stacksRailwayEnvironmentDetails = graphql`
  query stacksRailwayEnvironmentDetailsQuery(
    $environmentId: String!
    $projectId: String!
  ) {
    environment(id: $environmentId, projectId: $projectId) {
      id
      name
      serviceInstances(first: 100) {
        edges {
          node {
            serviceId
            serviceName
            upstreamUrl
            domains {
              serviceDomains {
                domain
                syncStatus
                targetPort
              }
            }
            latestDeployment {
              id
              status
              url
              instances {
                id
                status
              }
            }
          }
        }
      }
    }
  }
`;

const stacksCreateRailwayEnvironment = graphql`
  mutation stacksCreateRailwayEnvironmentMutation(
    $input: EnvironmentCreateInput!
  ) {
    environmentCreate(input: $input) {
      id
      name
    }
  }
`;

const stacksCreateRailwayService = graphql`
  mutation stacksCreateRailwayServiceMutation($input: ServiceCreateInput!) {
    serviceCreate(input: $input) {
      id
      name
    }
  }
`;

const stacksUpdateRailwayServiceInstance = graphql`
  mutation stacksUpdateRailwayServiceInstanceMutation(
    $environmentId: String!
    $serviceId: String!
    $input: ServiceInstanceUpdateInput!
  ) {
    serviceInstanceUpdate(
      environmentId: $environmentId
      serviceId: $serviceId
      input: $input
    )
  }
`;

const stacksDeployRailwayService = graphql`
  mutation stacksDeployRailwayServiceMutation(
    $environmentId: String!
    $serviceId: String!
  ) {
    serviceInstanceDeployV2(
      environmentId: $environmentId
      serviceId: $serviceId
    )
  }
`;

const stacksRestartRailwayDeployment = graphql`
  mutation stacksRestartRailwayDeploymentMutation($deploymentId: String!) {
    deploymentRestart(id: $deploymentId)
  }
`;

const stacksStopRailwayDeployment = graphql`
  mutation stacksStopRailwayDeploymentMutation($deploymentId: String!) {
    deploymentStop(id: $deploymentId)
  }
`;

const stacksUpsertRailwayServiceVariables = graphql`
  mutation stacksUpsertRailwayServiceVariablesMutation(
    $input: VariableCollectionUpsertInput!
  ) {
    variableCollectionUpsert(input: $input)
  }
`;

const stacksRailwayWorkspaceForTemplate = graphql`
  query stacksRailwayWorkspaceForTemplateQuery {
    me {
      workspaces {
        id
      }
    }
  }
`;

const stacksRailwayTemplate = graphql`
  query stacksRailwayTemplateQuery($code: String, $id: String) {
    template(code: $code, id: $id) {
      id
      code
      serializedConfig
    }
  }
`;

const stacksTemplateDeployV2 = graphql`
  mutation stacksTemplateDeployV2Mutation($input: TemplateDeployV2Input!) {
    templateDeployV2(input: $input) {
      projectId
      workflowId
    }
  }
`;

const stacksServiceDomainCreate = graphql`
  mutation stacksServiceDomainCreateMutation($input: ServiceDomainCreateInput!) {
    serviceDomainCreate(input: $input) {
      id
      domain
      syncStatus
      serviceId
      environmentId
      targetPort
    }
  }
`;

export async function deleteRailwayEnvironment(id: string) {
  return await makeRailwayGraphQLRequest<stacksDeleteRailwayEnvironmentMutation>(
    stacksDeleteRailwayEnvironment,
    { id },
  );
}

export async function listRailwayEnvironmentsForProject(projectId: string) {
  const data = await makeRailwayGraphQLRequest<stacksRailwayEnvironmentsQuery>(
    stacksRailwayEnvironments,
    { projectId },
  );

  return data.environments.edges.map((edge) => edge.node);
}

export async function getRailwayEnvironmentDetails(input: {
  projectId: string;
  environmentId: string;
}) {
  const data =
    await makeRailwayGraphQLRequest<stacksRailwayEnvironmentDetailsQuery>(
      stacksRailwayEnvironmentDetails,
      {
        environmentId: input.environmentId,
        projectId: input.projectId,
      },
    );

  return {
    id: data.environment.id,
    name: data.environment.name,
    serviceInstances: data.environment.serviceInstances.edges.map(
      (edge) => ({
        serviceId: edge.node.serviceId,
        serviceName: edge.node.serviceName,
        upstreamUrl: edge.node.upstreamUrl,
        serviceDomains: edge.node.domains.serviceDomains.map((domain) => ({
          domain: domain.domain,
          syncStatus: domain.syncStatus,
          targetPort: domain.targetPort ?? null,
        })),
        latestDeployment: edge.node.latestDeployment
          ? {
              id: edge.node.latestDeployment.id,
              status: edge.node.latestDeployment.status,
              url: edge.node.latestDeployment.url,
              instances: edge.node.latestDeployment.instances.map(
                (instance) => ({
                  id: instance.id,
                  status: instance.status,
                }),
              ),
            }
          : null,
      }),
    ),
  };
}

export async function createRailwayServiceDomain(input: {
  environmentId: string;
  serviceId: string;
  targetPort?: number;
}) {
  const data = await makeRailwayGraphQLRequest<stacksServiceDomainCreateMutation>(
    stacksServiceDomainCreate,
    {
      input: {
        environmentId: input.environmentId,
        serviceId: input.serviceId,
        targetPort: input.targetPort,
      },
    },
  );

  return data.serviceDomainCreate;
}

export async function createRailwayEnvironment(input: {
  projectId: string;
  name: string;
}) {
  const data =
    await makeRailwayGraphQLRequest<stacksCreateRailwayEnvironmentMutation>(
      stacksCreateRailwayEnvironment,
      {
        input: {
          name: input.name,
          projectId: input.projectId,
          skipInitialDeploys: true,
        },
      },
    );

  return {
    id: data.environmentCreate.id,
    name: data.environmentCreate.name,
    serviceInstances: [] as Array<{ serviceId: string; serviceName: string }>,
  };
}

export async function createRailwayService(input: {
  input: stacksCreateRailwayServiceMutation$variables['input'];
}) {
  const data =
    await makeRailwayGraphQLRequest<stacksCreateRailwayServiceMutation>(
      stacksCreateRailwayService,
      {
        input: input.input,
      },
    );

  return data.serviceCreate;
}

export async function updateRailwayServiceInstance(input: {
  environmentId: string;
  serviceId: string;
  input: {
    dockerfilePath?: string;
    rootDirectory?: string;
    buildCommand?: string;
    startCommand?: string;
  };
}) {
  await makeRailwayGraphQLRequest<stacksUpdateRailwayServiceInstanceMutation>(
    stacksUpdateRailwayServiceInstance,
    {
      environmentId: input.environmentId,
      serviceId: input.serviceId,
      input: input.input,
    },
  );
}

export async function deployRailwayService(input: {
  environmentId: string;
  serviceId: string;
}) {
  await makeRailwayGraphQLRequest<stacksDeployRailwayServiceMutation>(
    stacksDeployRailwayService,
    {
      environmentId: input.environmentId,
      serviceId: input.serviceId,
    },
  );
}

export async function restartRailwayDeployment(input: { deploymentId: string }) {
  const data = await makeRailwayGraphQLRequest<stacksRestartRailwayDeploymentMutation>(
    stacksRestartRailwayDeployment,
    {
      deploymentId: input.deploymentId,
    },
  );

  return data.deploymentRestart;
}

export async function stopRailwayDeployment(input: { deploymentId: string }) {
  const data = await makeRailwayGraphQLRequest<stacksStopRailwayDeploymentMutation>(
    stacksStopRailwayDeployment,
    {
      deploymentId: input.deploymentId,
    },
  );

  return data.deploymentStop;
}

export async function upsertRailwayServiceVariables(input: {
  input: stacksUpsertRailwayServiceVariablesMutation$variables['input'];
}) {
  return await makeRailwayGraphQLRequest<stacksUpsertRailwayServiceVariablesMutation>(
    stacksUpsertRailwayServiceVariables,
    {
      input: input.input,
    },
  );
}

export async function getRailwayWorkspaceIdForTemplateDeploy() {
  const data =
    await makeRailwayGraphQLRequest<stacksRailwayWorkspaceForTemplateQuery>(
      stacksRailwayWorkspaceForTemplate,
      {},
    );
  const workspaceId = nullthrows(
    data.me.workspaces[0]?.id,
    'No Railway workspace available for template deployment. Check token permissions.',
  );
  return workspaceId;
}

export async function getRailwayTemplate(input: {
  code: string | null;
  id: string | null;
}) {
  const response = await makeRailwayGraphQLRequest<stacksRailwayTemplateQuery>(
    stacksRailwayTemplate,
    {
      code: input.code,
      id: input.id,
    },
  );
  return response.template;
}

export async function templateDeployV2(input: {
  input: {
    projectId: string;
    environmentId: string;
    templateId: string;
    workspaceId: string;
    serializedConfig: unknown;
  };
}) {
  return await makeRailwayGraphQLRequest<stacksTemplateDeployV2Mutation>(
    stacksTemplateDeployV2,
    {
      input: input.input,
    },
  );
}
