CREATE TABLE "premium" (
	"user_id" text PRIMARY KEY NOT NULL,
	"active" boolean NOT NULL,
	"until" timestamp NOT NULL,
	"plan" text NOT NULL,
	"store" text NOT NULL,
	"renews" boolean NOT NULL,
	"trial" text NOT NULL,
	"heard_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "premium" ADD CONSTRAINT "premium_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;