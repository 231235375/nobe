ALTER TABLE "user" ADD COLUMN "uid" INTEGER;

WITH ordered_users AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, "id" ASC)::INTEGER AS "uid"
  FROM "user"
)
UPDATE "user" AS users
SET "uid" = ordered_users."uid"
FROM ordered_users
WHERE users."id" = ordered_users."id";

CREATE SEQUENCE "user_uid_seq" OWNED BY "user"."uid";
SELECT setval('"user_uid_seq"', COALESCE(MAX("uid"), 1), COUNT(*) > 0) FROM "user";
ALTER TABLE "user" ALTER COLUMN "uid" SET DEFAULT nextval('"user_uid_seq"');
ALTER TABLE "user" ALTER COLUMN "uid" SET NOT NULL;
CREATE UNIQUE INDEX "user_uid_key" ON "user"("uid");
