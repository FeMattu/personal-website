-- Portfolio v2 (docs/design/portfolio-spec.md §6): the content model is replaced wholesale.
-- Auth.js tables are kept. Old content tables only held seed data (re-seeded by prisma/seed.ts).

DROP TABLE IF EXISTS "Certification" CASCADE;
DROP TABLE IF EXISTS "CertificationTranslation" CASCADE;
DROP TABLE IF EXISTS "ContactMessage" CASCADE;
DROP TABLE IF EXISTS "Education" CASCADE;
DROP TABLE IF EXISTS "EducationTranslation" CASCADE;
DROP TABLE IF EXISTS "Experience" CASCADE;
DROP TABLE IF EXISTS "ExperienceTag" CASCADE;
DROP TABLE IF EXISTS "ExperienceTranslation" CASCADE;
DROP TABLE IF EXISTS "PhotoAlbum" CASCADE;
DROP TABLE IF EXISTS "PhotoAlbumTranslation" CASCADE;
DROP TABLE IF EXISTS "PhotoTag" CASCADE;
DROP TABLE IF EXISTS "PhotoTranslation" CASCADE;
DROP TABLE IF EXISTS "PhotoVariant" CASCADE;
DROP TABLE IF EXISTS "ProjectImage" CASCADE;
DROP TABLE IF EXISTS "ProjectSkill" CASCADE;
DROP TABLE IF EXISTS "ProjectTag" CASCADE;
DROP TABLE IF EXISTS "ProjectTranslation" CASCADE;
DROP TABLE IF EXISTS "SiteSettingsTranslation" CASCADE;
DROP TABLE IF EXISTS "Skill" CASCADE;
DROP TABLE IF EXISTS "SkillCategory" CASCADE;
DROP TABLE IF EXISTS "SkillCategoryTranslation" CASCADE;
DROP TABLE IF EXISTS "SkillTranslation" CASCADE;
DROP TABLE IF EXISTS "SocialLink" CASCADE;
DROP TABLE IF EXISTS "SpokenLanguage" CASCADE;
DROP TABLE IF EXISTS "SpokenLanguageTranslation" CASCADE;
DROP TABLE IF EXISTS "Tag" CASCADE;
DROP TABLE IF EXISTS "Locale" CASCADE;
DROP TABLE IF EXISTS "Photo" CASCADE;
DROP TABLE IF EXISTS "Project" CASCADE;
DROP TABLE IF EXISTS "SiteSettings" CASCADE;
DROP TYPE IF EXISTS "ContentStatus";
DROP TYPE IF EXISTS "ImageFormat";
DROP TYPE IF EXISTS "LanguageProficiency";
DROP TYPE IF EXISTS "MessageStatus";
DROP TYPE IF EXISTS "SkillLevel";
DROP TYPE IF EXISTS "SocialKind";
DROP TYPE IF EXISTS "TagKind";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";
-- CreateEnum
CREATE TYPE "Status" AS ENUM ('DRAFT', 'PUBLISHED');
-- CreateEnum
CREATE TYPE "EntryKind" AS ENUM ('EXPERIENCE', 'EDUCATION');
-- CreateEnum
CREATE TYPE "PreviewMode" AS ENUM ('AUTO', 'UPLOAD', 'NONE');
-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "content" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Entry" (
    "id" TEXT NOT NULL,
    "kind" "EntryKind" NOT NULL,
    "slug" TEXT NOT NULL,
    "org" TEXT NOT NULL,
    "about" JSONB NOT NULL,
    "place" TEXT NOT NULL DEFAULT '',
    "logoKey" TEXT,
    "initials" TEXT,
    "startDate" DATE,
    "endDate" DATE,
    "periodLabel" TEXT,
    "note" JSONB,
    "skills" TEXT[],
    "projectId" TEXT,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Entry_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "title" JSONB NOT NULL,
    "period" TEXT NOT NULL DEFAULT '',
    "points" JSONB NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "SkillGroup" (
    "id" TEXT NOT NULL,
    "label" JSONB NOT NULL,
    "items" TEXT[],
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SkillGroup_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" JSONB NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Web',
    "year" INTEGER NOT NULL,
    "tags" TEXT[],
    "role" JSONB NOT NULL,
    "client" TEXT,
    "stack" TEXT[],
    "links" JSONB NOT NULL,
    "previewMode" "PreviewMode" NOT NULL DEFAULT 'NONE',
    "liveUrl" TEXT,
    "previewKey" TEXT,
    "sections" JSONB NOT NULL,
    "gallery" JSONB NOT NULL,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "PhotoCategory" (
    "id" TEXT NOT NULL,
    "name" JSONB NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PhotoCategory_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Photo" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "variants" JSONB NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "blurDataUrl" TEXT,
    "title" TEXT NOT NULL DEFAULT '',
    "alt" JSONB NOT NULL,
    "categoryId" TEXT,
    "camera" TEXT,
    "lens" TEXT,
    "settings" TEXT,
    "showExif" BOOLEAN NOT NULL DEFAULT true,
    "showOnHome" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Publication" (
    "id" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "ChangeLog" (
    "id" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL DEFAULT '',
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChangeLog_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "locale" TEXT,
    "ipHash" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE UNIQUE INDEX "Entry_slug_key" ON "Entry"("slug");
-- CreateIndex
CREATE INDEX "Entry_kind_position_idx" ON "Entry"("kind", "position");
-- CreateIndex
CREATE INDEX "Role_entryId_position_idx" ON "Role"("entryId", "position");
-- CreateIndex
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");
-- CreateIndex
CREATE INDEX "Project_status_position_idx" ON "Project"("status", "position");
-- CreateIndex
CREATE UNIQUE INDEX "Photo_contentHash_key" ON "Photo"("contentHash");
-- CreateIndex
CREATE INDEX "Photo_categoryId_position_idx" ON "Photo"("categoryId", "position");
-- CreateIndex
CREATE INDEX "Publication_createdAt_idx" ON "Publication"("createdAt");
-- CreateIndex
CREATE INDEX "ChangeLog_createdAt_idx" ON "ChangeLog"("createdAt");
-- CreateIndex
CREATE UNIQUE INDEX "ChangeLog_entity_entityId_summary_key" ON "ChangeLog"("entity", "entityId", "summary");
-- CreateIndex
CREATE INDEX "Message_ipHash_createdAt_idx" ON "Message"("ipHash", "createdAt");
-- CreateIndex
CREATE INDEX "Message_createdAt_idx" ON "Message"("createdAt");
-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Role" ADD CONSTRAINT "Role_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "Entry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "PhotoCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
