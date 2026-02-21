import { relations } from 'drizzle-orm';
import { integer, pgTable, varchar } from 'drizzle-orm/pg-core';

export const projectsTable = pgTable('projects', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  githubRepo: varchar({ length: 255 }),
  askewStack: varchar({ length: 255 }),
  devService: varchar({ length: 255 }),
  agent: varchar({ length: 64 }),
  railwayProjectID: varchar({ length: 36 }),
});

export const stacks = pgTable('stacks', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  railwayEnvironmentID: varchar({ length: 64 }),
  railwayEnvironmentName: varchar({ length: 255 }),
  railwayDevServiceID: varchar({ length: 64 }),
  environmentMode: varchar({ length: 16 }),
  projectId: integer('projectId')
    .notNull()
    .references(() => projectsTable.id, { onDelete: 'cascade' }),
});

export const projectsRelations = relations(projectsTable, ({ many }) => ({
  stacks: many(stacks),
}));

export const stacksRelations = relations(stacks, ({ one }) => ({
  project: one(projectsTable, {
    fields: [stacks.projectId],
    references: [projectsTable.id],
  }),
}));
