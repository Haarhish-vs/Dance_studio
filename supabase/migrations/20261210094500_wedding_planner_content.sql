CREATE TABLE IF NOT EXISTS public.wedding_service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wedding_services
  ADD COLUMN IF NOT EXISTS category_id uuid NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'wedding_services_category_id_fkey'
      AND conrelid = 'public.wedding_services'::regclass
  ) THEN
    ALTER TABLE public.wedding_services
      ADD CONSTRAINT wedding_services_category_id_fkey
      FOREIGN KEY (category_id)
      REFERENCES public.wedding_service_categories (id)
      ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS wedding_services_category_order_idx
  ON public.wedding_services (category_id, sort_order, name);

CREATE TABLE IF NOT EXISTS public.wedding_planner_content (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  hero_title text NOT NULL DEFAULT 'Wedding Planner',
  hero_subtitle text NOT NULL DEFAULT 'Complete Wedding & Event Arrangements',
  hero_description text NOT NULL DEFAULT 'From traditional ceremonies to grand celebrations, we plan, organise and execute memorable weddings with perfection and creativity.',
  hero_image_url text,
  hero_cloudinary_public_id text,
  hero_highlights jsonb NOT NULL DEFAULT '[{"label":"Complete Planning","icon":"calendar"},{"label":"Professional Team","icon":"people"},{"label":"Memorable Celebrations","icon":"diamond"}]'::jsonb
    CHECK (jsonb_typeof(hero_highlights) = 'array'),
  services_heading text NOT NULL DEFAULT 'Our Wedding Services',
  services_description text NOT NULL DEFAULT 'End-to-end wedding arrangements customized to your needs.',
  highlights_heading text NOT NULL DEFAULT 'Wedding Highlights',
  why_heading text NOT NULL DEFAULT 'Why Choose Sri Abinayas?',
  why_items jsonb NOT NULL DEFAULT '[{"title":"Experienced Team","description":"","icon":"star"},{"title":"Customized Packages","description":"","icon":"handshake"},{"title":"Quality Service","description":"","icon":"award"},{"title":"On-Time Execution","description":"","icon":"calendar"},{"title":"Memorable Experience","description":"","icon":"heart"}]'::jsonb
    CHECK (jsonb_typeof(why_items) = 'array'),
  cta_heading text NOT NULL DEFAULT 'Plan Your Dream Wedding with Us',
  cta_description text NOT NULL DEFAULT 'Get in touch for customized wedding planning and event arrangements.',
  cta_button_text text NOT NULL DEFAULT 'Enquire Now on WhatsApp',
  section_visibility jsonb NOT NULL DEFAULT '{"hero":true,"services":true,"highlights":true,"why_choose_us":true,"cta":true}'::jsonb
    CHECK (jsonb_typeof(section_visibility) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.wedding_planner_content (id)
VALUES (true)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.wedding_planner_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url text NOT NULL,
  cloudinary_public_id text NOT NULL,
  alt_text text,
  caption text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wedding_service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_planner_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_planner_highlights ENABLE ROW LEVEL SECURITY;

INSERT INTO public.wedding_services (name, slug, is_published, sort_order)
SELECT seed.name, seed.slug, true, seed.sort_order
FROM (VALUES
  ('Traditional Decorations', 'traditional-decorations', 10),
  ('Bride & Groom Garlands', 'bride-groom-garlands', 20),
  ('Wedding Hall Booking', 'wedding-hall-booking', 30),
  ('Invitation Arrangements', 'invitation-arrangements', 40),
  ('Stage Decoration', 'stage-decoration', 50),
  ('Vegetable Decorations', 'vegetable-decorations', 60),
  ('Balloon Arch Decoration', 'balloon-arch-decoration', 70),
  ('Orchestra & Light Music', 'orchestra-light-music', 80),
  ('Dance Performances', 'dance-performances', 90),
  ('Comedy Entertainment', 'comedy-entertainment', 100),
  ('Catering (Veg & Non-Veg)', 'catering-veg-non-veg', 110),
  ('Transportation Arrangements', 'transportation-arrangements', 120),
  ('Makeup Services', 'makeup-services', 130),
  ('Bride & Groom Styling', 'bride-groom-styling', 140),
  ('Wedding Couple Procession', 'wedding-couple-procession', 150),
  (E'Bachelor''s Party Arrangements', 'bachelors-party-arrangements', 160)
) AS seed(name, slug, sort_order)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.wedding_services AS existing
  WHERE existing.slug = seed.slug
);