-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "WorkOrderStatus" ADD VALUE 'PENDING_VALIDATION';
ALTER TYPE "WorkOrderStatus" ADD VALUE 'VALIDATED';
ALTER TYPE "WorkOrderStatus" ADD VALUE 'REJECTED';

-- AlterTable
ALTER TABLE "work_order_status_history" ADD COLUMN     "changedById" TEXT;

-- AlterTable
ALTER TABLE "work_orders" ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "isExtraordinary" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "extraordinary_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "extraordinary_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "extraordinary_categories_name_key" ON "extraordinary_categories"("name");

-- CreateIndex
CREATE INDEX "work_orders_isExtraordinary_idx" ON "work_orders"("isExtraordinary");

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "extraordinary_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_status_history" ADD CONSTRAINT "work_order_status_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Početna lista kategorija iz prijedloga (administrator je može mijenjati u aplikaciji)
INSERT INTO "extraordinary_categories" ("id", "name", "updatedAt") VALUES
  (gen_random_uuid()::text, 'Kvar opreme', CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Oštećenje', CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Saobraćajna nezgoda', CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Hitna intervencija', CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Ostalo', CURRENT_TIMESTAMP);
