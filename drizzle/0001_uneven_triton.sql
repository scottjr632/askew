ALTER TABLE "stacks" DROP CONSTRAINT "stacks_projectId_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "stacks" ALTER COLUMN "projectId" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "stacks" ADD CONSTRAINT "stacks_projectId_projects_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;