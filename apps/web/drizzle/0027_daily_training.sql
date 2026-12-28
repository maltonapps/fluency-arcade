CREATE TABLE "training" (
	"user_id" text NOT NULL,
	"pack_id" text NOT NULL,
	"day" date NOT NULL,
	"sets" jsonb NOT NULL,
	CONSTRAINT "training_user_id_pack_id_day_pk" PRIMARY KEY("user_id","pack_id","day")
);
--> statement-breakpoint
ALTER TABLE "training" ADD CONSTRAINT "training_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;