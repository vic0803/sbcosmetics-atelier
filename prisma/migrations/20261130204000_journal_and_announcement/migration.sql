-- AlterTable: add storefront promo/announcement bar fields to site_seo_config
ALTER TABLE "site_seo_config"
ADD COLUMN "announcement_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "announcement_uk" TEXT,
ADD COLUMN "announcement_en" TEXT,
ADD COLUMN "announcement_href" TEXT;

-- CreateTable: journal_articles
CREATE TABLE "journal_articles" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cover_url" TEXT NOT NULL,
    "category_uk" TEXT NOT NULL,
    "category_en" TEXT NOT NULL,
    "read_time_uk" TEXT NOT NULL DEFAULT '4 хв читання',
    "read_time_en" TEXT NOT NULL DEFAULT '4 min read',
    "date_label_uk" TEXT NOT NULL DEFAULT '',
    "date_label_en" TEXT NOT NULL DEFAULT '',
    "title_uk" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "excerpt_uk" TEXT NOT NULL,
    "excerpt_en" TEXT NOT NULL,
    "sections_json" JSONB NOT NULL DEFAULT '[]',
    "featured_product_ids" JSONB NOT NULL DEFAULT '[]',
    "seo_title_uk" TEXT,
    "seo_title_en" TEXT,
    "seo_description_uk" TEXT,
    "seo_description_en" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journal_articles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "journal_articles_slug_key" ON "journal_articles"("slug");
CREATE INDEX "journal_articles_is_published_published_at_idx" ON "journal_articles"("is_published", "published_at" DESC);
