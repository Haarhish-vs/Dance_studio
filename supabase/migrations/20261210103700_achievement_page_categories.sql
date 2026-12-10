CREATE TABLE IF NOT EXISTS public.achievement_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  slug text NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.achievements
  ADD COLUMN IF NOT EXISTS category_id uuid NULL,
  ADD COLUMN IF NOT EXISTS supporting_text text NULL,
  ADD COLUMN IF NOT EXISTS recognition_details text NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'achievements_category_id_fkey'
      AND conrelid = 'public.achievements'::regclass
  ) THEN
    ALTER TABLE public.achievements
      ADD CONSTRAINT achievements_category_id_fkey
      FOREIGN KEY (category_id)
      REFERENCES public.achievement_categories (id)
      ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS achievements_category_published_order_idx
  ON public.achievements (category_id, is_published, sort_order, id);

CREATE INDEX IF NOT EXISTS achievement_images_achievement_order_idx
  ON public.achievement_images (achievement_id, sort_order, id);

ALTER TABLE public.achievement_categories ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.achievement_categories
  TO service_role;

INSERT INTO public.achievement_categories (name, slug, sort_order)
VALUES
  ('Awards & Trophies', 'awards-trophies', 10),
  ('Certificates & Recognitions', 'certificates-recognitions', 20),
  ('Our Journey & Memories', 'journey-memories', 30)
ON CONFLICT (slug) DO NOTHING;
