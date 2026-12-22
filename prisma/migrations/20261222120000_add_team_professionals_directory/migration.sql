-- Team & Professionals Directory — fully additive migration.
-- Creates the professional-profile tables, enums and indexes, and adds a
-- nullable attribution column to ProjectInquiry. No existing table, column,
-- index or row is dropped, rewritten or renamed.

-- CreateEnum
CREATE TYPE "TeamRelationshipType" AS ENUM ('CORE_TEAM', 'EMPLOYEE', 'FREELANCE', 'INDEPENDENT_CONTRACTOR', 'STRATEGIC_PARTNER');

-- CreateEnum
CREATE TYPE "TeamAvailabilityStatus" AS ENUM ('AVAILABLE', 'LIMITED_AVAILABILITY', 'UNAVAILABLE', 'NOT_DISCLOSED');

-- CreateEnum
CREATE TYPE "TeamPublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "TeamDepartment" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameFr" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descriptionEn" TEXT,
    "descriptionFr" TEXT,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamDepartment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "professionalTitleEn" TEXT NOT NULL,
    "professionalTitleFr" TEXT,
    "shortBioEn" TEXT NOT NULL,
    "shortBioFr" TEXT,
    "biographyEn" TEXT,
    "biographyFr" TEXT,
    "philosophyEn" TEXT,
    "philosophyFr" TEXT,
    "profileImageUrl" TEXT,
    "profileImagePublicId" TEXT,
    "profileImageAlt" TEXT,
    "coverImageUrl" TEXT,
    "coverImagePublicId" TEXT,
    "coverImageAlt" TEXT,
    "location" TEXT,
    "country" TEXT,
    "relationshipType" "TeamRelationshipType" NOT NULL DEFAULT 'EMPLOYEE',
    "departmentId" TEXT,
    "yearsOfExperience" INTEGER,
    "availabilityStatus" "TeamAvailabilityStatus" NOT NULL DEFAULT 'NOT_DISCLOSED',
    "employmentStartDate" TIMESTAMP(3),
    "isFounder" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "status" "TeamPublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "seoTitleEn" TEXT,
    "seoTitleFr" TEXT,
    "seoDescriptionEn" TEXT,
    "seoDescriptionFr" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamSkill" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamSkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamMemberSkill" (
    "teamMemberId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "proficiencyLevel" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamMemberSkill_pkey" PRIMARY KEY ("teamMemberId","skillId")
);

-- CreateTable
CREATE TABLE "TeamExperience" (
    "id" TEXT NOT NULL,
    "teamMemberId" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "positionEn" TEXT NOT NULL,
    "positionFr" TEXT,
    "descriptionEn" TEXT,
    "descriptionFr" TEXT,
    "location" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamExperience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamEducation" (
    "id" TEXT NOT NULL,
    "teamMemberId" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "qualificationEn" TEXT NOT NULL,
    "qualificationFr" TEXT,
    "fieldOfStudy" TEXT,
    "descriptionEn" TEXT,
    "descriptionFr" TEXT,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "credentialUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamEducation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamCertification" (
    "id" TEXT NOT NULL,
    "teamMemberId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "issuingOrganization" TEXT NOT NULL,
    "issueDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "credentialId" TEXT,
    "credentialUrl" TEXT,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamCertification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamPortfolioItem" (
    "id" TEXT NOT NULL,
    "teamMemberId" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleFr" TEXT,
    "slug" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "descriptionFr" TEXT,
    "roleEn" TEXT,
    "roleFr" TEXT,
    "projectUrl" TEXT,
    "repositoryUrl" TEXT,
    "coverImageUrl" TEXT,
    "coverImagePublicId" TEXT,
    "coverImageAlt" TEXT,
    "galleryImages" JSONB,
    "technologies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "completionDate" TIMESTAMP(3),
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamPortfolioItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamPortfolioCaseStudy" (
    "portfolioItemId" TEXT NOT NULL,
    "caseStudyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeamPortfolioCaseStudy_pkey" PRIMARY KEY ("portfolioItemId","caseStudyId")
);

-- CreateTable
CREATE TABLE "TeamMemberSocialLink" (
    "id" TEXT NOT NULL,
    "teamMemberId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "label" TEXT,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamMemberSocialLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeamProjectAssignment" (
    "id" TEXT NOT NULL,
    "teamMemberId" TEXT NOT NULL,
    "clientId" TEXT,
    "clientProjectId" TEXT,
    "roleEn" TEXT,
    "roleFr" TEXT,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamProjectAssignment_pkey" PRIMARY KEY ("id")
);

-- AlterTable: optional professional attribution on existing project inquiries
ALTER TABLE "ProjectInquiry" ADD COLUMN "teamMemberId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "TeamDepartment_slug_key" ON "TeamDepartment"("slug");
CREATE INDEX "TeamDepartment_isActive_sortOrder_idx" ON "TeamDepartment"("isActive", "sortOrder");
CREATE INDEX "TeamDepartment_sortOrder_idx" ON "TeamDepartment"("sortOrder");

CREATE UNIQUE INDEX "TeamMember_slug_key" ON "TeamMember"("slug");
CREATE INDEX "TeamMember_status_isPublished_archivedAt_idx" ON "TeamMember"("status", "isPublished", "archivedAt");
CREATE INDEX "TeamMember_status_sortOrder_idx" ON "TeamMember"("status", "sortOrder");
CREATE INDEX "TeamMember_departmentId_status_idx" ON "TeamMember"("departmentId", "status");
CREATE INDEX "TeamMember_isFeatured_status_idx" ON "TeamMember"("isFeatured", "status");
CREATE INDEX "TeamMember_relationshipType_idx" ON "TeamMember"("relationshipType");
CREATE INDEX "TeamMember_publishedAt_idx" ON "TeamMember"("publishedAt");
CREATE INDEX "TeamMember_updatedAt_idx" ON "TeamMember"("updatedAt");

CREATE UNIQUE INDEX "TeamSkill_slug_key" ON "TeamSkill"("slug");
CREATE INDEX "TeamSkill_category_idx" ON "TeamSkill"("category");
CREATE INDEX "TeamSkill_name_idx" ON "TeamSkill"("name");

CREATE INDEX "TeamMemberSkill_skillId_idx" ON "TeamMemberSkill"("skillId");
CREATE INDEX "TeamMemberSkill_teamMemberId_sortOrder_idx" ON "TeamMemberSkill"("teamMemberId", "sortOrder");

CREATE INDEX "TeamExperience_teamMemberId_sortOrder_idx" ON "TeamExperience"("teamMemberId", "sortOrder");
CREATE INDEX "TeamExperience_teamMemberId_startDate_idx" ON "TeamExperience"("teamMemberId", "startDate" DESC);

CREATE INDEX "TeamEducation_teamMemberId_sortOrder_idx" ON "TeamEducation"("teamMemberId", "sortOrder");

CREATE INDEX "TeamCertification_teamMemberId_sortOrder_idx" ON "TeamCertification"("teamMemberId", "sortOrder");

CREATE UNIQUE INDEX "TeamPortfolioItem_teamMemberId_slug_key" ON "TeamPortfolioItem"("teamMemberId", "slug");
CREATE INDEX "TeamPortfolioItem_teamMemberId_sortOrder_idx" ON "TeamPortfolioItem"("teamMemberId", "sortOrder");
CREATE INDEX "TeamPortfolioItem_teamMemberId_isPublished_idx" ON "TeamPortfolioItem"("teamMemberId", "isPublished");

CREATE INDEX "TeamPortfolioCaseStudy_caseStudyId_idx" ON "TeamPortfolioCaseStudy"("caseStudyId");

CREATE INDEX "TeamMemberSocialLink_teamMemberId_sortOrder_idx" ON "TeamMemberSocialLink"("teamMemberId", "sortOrder");

CREATE INDEX "TeamProjectAssignment_teamMemberId_idx" ON "TeamProjectAssignment"("teamMemberId");
CREATE INDEX "TeamProjectAssignment_clientId_idx" ON "TeamProjectAssignment"("clientId");
CREATE INDEX "TeamProjectAssignment_clientProjectId_idx" ON "TeamProjectAssignment"("clientProjectId");

CREATE INDEX "ProjectInquiry_teamMemberId_idx" ON "ProjectInquiry"("teamMemberId");

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "TeamDepartment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TeamMemberSkill" ADD CONSTRAINT "TeamMemberSkill_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamMemberSkill" ADD CONSTRAINT "TeamMemberSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "TeamSkill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamExperience" ADD CONSTRAINT "TeamExperience_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamEducation" ADD CONSTRAINT "TeamEducation_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamCertification" ADD CONSTRAINT "TeamCertification_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamPortfolioItem" ADD CONSTRAINT "TeamPortfolioItem_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamPortfolioCaseStudy" ADD CONSTRAINT "TeamPortfolioCaseStudy_portfolioItemId_fkey" FOREIGN KEY ("portfolioItemId") REFERENCES "TeamPortfolioItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamPortfolioCaseStudy" ADD CONSTRAINT "TeamPortfolioCaseStudy_caseStudyId_fkey" FOREIGN KEY ("caseStudyId") REFERENCES "CaseStudy"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamMemberSocialLink" ADD CONSTRAINT "TeamMemberSocialLink_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamProjectAssignment" ADD CONSTRAINT "TeamProjectAssignment_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamProjectAssignment" ADD CONSTRAINT "TeamProjectAssignment_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamProjectAssignment" ADD CONSTRAINT "TeamProjectAssignment_clientProjectId_fkey" FOREIGN KEY ("clientProjectId") REFERENCES "ClientProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectInquiry" ADD CONSTRAINT "ProjectInquiry_teamMemberId_fkey" FOREIGN KEY ("teamMemberId") REFERENCES "TeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;
