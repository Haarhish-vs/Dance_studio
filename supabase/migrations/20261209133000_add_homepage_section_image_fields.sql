ALTER TABLE public.homepage_sections
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS cloudinary_public_id text;
