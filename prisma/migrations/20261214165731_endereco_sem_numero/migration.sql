ALTER TABLE "CustomerAddress"
    ALTER COLUMN "number" DROP NOT NULL,
    ADD COLUMN "reference" TEXT,
    ADD COLUMN "latitude" DOUBLE PRECISION,
    ADD COLUMN "longitude" DOUBLE PRECISION;

ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_number_or_pin_check" CHECK (
    ("number" IS NOT NULL AND "reference" IS NULL AND "latitude" IS NULL AND "longitude" IS NULL)
    OR (
        "number" IS NULL
        AND "reference" IS NOT NULL AND length(trim("reference")) > 0
        AND "latitude" IS NOT NULL AND "latitude" BETWEEN -90 AND 90
        AND "longitude" IS NOT NULL AND "longitude" BETWEEN -180 AND 180
    )
);
