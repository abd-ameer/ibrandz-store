-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "sizeChartHeight" INTEGER,
ADD COLUMN     "sizeChartWidth" INTEGER;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "sizeChartHeight" INTEGER,
ADD COLUMN     "sizeChartWidth" INTEGER;

-- DEC-182: a chart is saved with its size, or not at all.
ALTER TABLE "Category" ADD CONSTRAINT "Category_size_chart_complete"
  CHECK (num_nulls("sizeChartKey", "sizeChartWidth", "sizeChartHeight") IN (0, 3));
ALTER TABLE "Product" ADD CONSTRAINT "Product_size_chart_complete"
  CHECK (num_nulls("sizeChartKey", "sizeChartWidth", "sizeChartHeight") IN (0, 3));
