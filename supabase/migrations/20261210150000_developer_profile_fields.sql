-- Add developer profile fields to existing developer_profile table
ALTER TABLE public.developer_profile
  ADD COLUMN IF NOT EXISTS clients_count integer,
  ADD COLUMN IF NOT EXISTS headline text,
  ADD COLUMN IF NOT EXISTS banner_image_url text,
  ADD COLUMN IF NOT EXISTS banner_cloudinary_public_id text,
  ADD COLUMN IF NOT EXISTS contact_link text;

-- Enable RLS and grant permissions
ALTER TABLE public.developer_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published developer profile"
  ON public.developer_profile;
DROP POLICY IF EXISTS "Public can read published developer profile"
  ON public.developer_profile;
CREATE POLICY "Public can read published developer profile"
  ON public.developer_profile
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Service role can manage developer profile"
  ON public.developer_profile;
CREATE POLICY "Service role can manage developer profile"
  ON public.developer_profile
  FOR ALL
  TO service_role
  USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.developer_profile TO service_role;

UPDATE public.developer_profile
SET
  full_name = 'Haarhish V S',
  designation = 'Freelance Software Developer',
  experience = '1.5+ years',
  bio = 'I build websites, mobile apps, and custom software that help businesses move forward with modern, practical digital experiences.',
  is_published = true,
  clients_count = 20,
  headline = 'Building Digital Experiences That Move Businesses Forward.',
  updated_at = now()
WHERE id = (
  SELECT id
  FROM public.developer_profile
  ORDER BY created_at ASC NULLS FIRST, id
  LIMIT 1
);

INSERT INTO public.developer_profile (
  full_name,
  designation,
  experience,
  bio,
  is_published,
  clients_count,
  headline,
  contact_link
)
SELECT
  'Haarhish V S',
  'Freelance Software Developer',
  '1.5+ years',
  'I build websites, mobile apps, and custom software that help businesses move forward with modern, practical digital experiences.',
  true,
  20,
  'Building Digital Experiences That Move Businesses Forward.',
  NULL
WHERE NOT EXISTS (SELECT 1 FROM public.developer_profile);

-- Ensure homepage service category exists
INSERT INTO public.service_categories (name, slug, description, is_active, sort_order)
VALUES ('Homepage', 'homepage', 'Core services shown on the homepage.', true, 0)
ON CONFLICT (slug) DO NOTHING;

-- Seed Software & Digital Solutions service
INSERT INTO public.services (
  category_id,
  name,
  slug,
  short_description,
  hero_description,
  description,
  learning_details,
  feature_highlights,
  benefits,
  cover_image_url,
  cloudinary_public_id,
  about_image_url,
  about_cloudinary_public_id,
  is_featured,
  is_published,
  sort_order
)
SELECT
  sc.id,
  'Software & Digital Solutions',
  'software-digital-solutions',
  'Website · Mobile App · Custom Software Development',
  'Professional software development services tailored to your business needs.',
  'We build scalable, modern digital solutions including websites, mobile applications, and custom software systems that help businesses grow and succeed in the digital era.',
  E'Website Development\nMobile App Development\nCustom Software Development',
  '["Website Development","Mobile App Development","Custom Software Development"]'::jsonb,
  ARRAY[]::text[],
  NULL,
  NULL,
  NULL,
  NULL,
  true,
  true,
  99
FROM public.service_categories sc
WHERE sc.slug = 'homepage'
ON CONFLICT (slug) DO NOTHING;