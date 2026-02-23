import RelayRuntime from 'relay-runtime';
import { makeRailwayGraphQLRequest } from './railwayGraphql';
import type { projectsCreateRailwayProjectMutation } from '../server-fns/__generated__/projectsCreateRailwayProjectMutation.graphql';
import type { projectsRailwayWorkspaceQuery } from '../server-fns/__generated__/projectsRailwayWorkspaceQuery.graphql';
import { nullthrows } from '@/lib/utils/nullthrows';

const { graphql } = RelayRuntime;

const projectsCreateRailwayProject = graphql`
  mutation projectsCreateRailwayProjectMutation($input: ProjectCreateInput!) {
    projectCreate(input: $input) {
      id
    }
  }
`;

const projectsRailwayWorkspace = graphql`
  query projectsRailwayWorkspaceQuery {
    me {
      workspaces {
        id
      }
    }
  }
`;

export async function getRailwayWorkspaceId() {
  const data = await makeRailwayGraphQLRequest<projectsRailwayWorkspaceQuery>(
    projectsRailwayWorkspace,
    {},
  );

  const workspaceId = nullthrows(
    data.me.workspaces[0]?.id,
    'No Railway workspace available for this API key. Check token permissions.',
  );

  return workspaceId;
}

export async function createEmptyRailwayProject(projectName: string) {
  const workspaceId = await getRailwayWorkspaceId();
  const data =
    await makeRailwayGraphQLRequest<projectsCreateRailwayProjectMutation>(
      projectsCreateRailwayProject,
      {
        input: {
          name: projectName,
          workspaceId,
        },
      },
    );

  return nullthrows(
    data.projectCreate.id,
    'Railway project creation did not return an ID.',
  );
}
