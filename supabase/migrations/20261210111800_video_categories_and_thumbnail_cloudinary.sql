CREATE TABLE public.video_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.videos
  ADD COLUMN category_id uuid,
  ADD COLUMN thumbnail_cloudinary_public_id text;

ALTER TABLE public.videos
  ADD CONSTRAINT videos_category_id_fkey
  FOREIGN KEY (category_id)
  REFERENCES public.video_categories(id)
  ON DELETE SET NULL;

CREATE INDEX videos_category_id_sort_order_idx
  ON public.videos (category_id, sort_order);

ALTER TABLE public.video_categories ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.video_categories TO anon, authenticated;
GRANT ALL ON public.video_categories TO service_role;

CREATE POLICY "Public can read active video categories"
  ON public.video_categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

INSERT INTO public.gallery_categories (name, slug, is_active, sort_order)
VALUES
  ('Western Dance', 'western-dance', true, 0),
  ('Bharatham', 'bharatham', true, 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.video_categories (name, slug, is_active, sort_order)
VALUES
  ('Western Dance', 'western-dance', true, 0),
  ('Bharatham', 'bharatham', true, 1)
ON CONFLICT (slug) DO NOTHING;
