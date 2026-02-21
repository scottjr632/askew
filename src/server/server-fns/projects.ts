import { createServerFn } from '@tanstack/react-start';
import { db } from '../db';

export const getProjects = createServerFn({ method: 'GET' }).handler(
  async () => {
    const projects = db.query.projectsTable.findMany();
    return projects;
  },
);
