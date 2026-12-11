ALTER TABLE "user" ADD COLUMN "uid" SERIAL NOT NULL;
CREATE UNIQUE INDEX "user_uid_key" ON "user"("uid");
