-- AlterTable: extend product_translations with SEO & AI Search (GEO) fields
ALTER TABLE "product_translations"
ADD COLUMN "seo_keywords" TEXT,
ADD COLUMN "og_image_url" TEXT,
ADD COLUMN "canonical_url" TEXT,
ADD COLUMN "no_index" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "ai_summary" TEXT,
ADD COLUMN "faq_json" JSONB;

-- CreateTable: site_seo_config (singleton global SEO & AI crawler configuration)
CREATE TABLE "site_seo_config" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "site_name" TEXT NOT NULL DEFAULT 'Sophie Bilynska Cosmetics',
    "default_title_uk" TEXT NOT NULL,
    "default_title_en" TEXT NOT NULL,
    "default_description_uk" TEXT NOT NULL,
    "default_description_en" TEXT NOT NULL,
    "default_og_image_url" TEXT,
    "llms_txt_intro" TEXT,
    "ai_bot_policy" JSONB NOT NULL DEFAULT '{}',
    "organization_json_ld" JSONB,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_seo_config_pkey" PRIMARY KEY ("id")
);
