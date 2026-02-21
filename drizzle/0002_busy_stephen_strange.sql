ALTER TABLE "projects" ALTER COLUMN "railwayProjectID" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "githubRepo" varchar(255);--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "askewStack" varchar(255);--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "devService" varchar(255);