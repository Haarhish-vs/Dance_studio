ALTER TABLE public.costume_categories
  ADD COLUMN IF NOT EXISTS collection_type text;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'costume_categories_collection_type_check'
      AND conrelid = 'public.costume_categories'::regclass
  ) THEN
    ALTER TABLE public.costume_categories
      ADD CONSTRAINT costume_categories_collection_type_check
      CHECK (
        collection_type IS NULL
        OR collection_type IN ('fancy_dress', 'bharatham_costumes')
      );
  END IF;
END;
$migration$;

ALTER TABLE public.costumes
  ADD COLUMN IF NOT EXISTS custom_fields jsonb NOT NULL DEFAULT '[]'::jsonb;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'costumes_custom_fields_array_check'
      AND conrelid = 'public.costumes'::regclass
  ) THEN
    ALTER TABLE public.costumes
      ADD CONSTRAINT costumes_custom_fields_array_check
      CHECK (jsonb_typeof(custom_fields) = 'array');
  END IF;
END;
$migration$;
