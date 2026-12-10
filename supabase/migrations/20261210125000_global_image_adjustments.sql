CREATE TABLE public.image_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cloudinary_public_id text NOT NULL,
  placement_key text NOT NULL,
  original_url text NOT NULL,
  adjustments jsonb NOT NULL DEFAULT '{"version":1,"fit":"fit","aspectRatio":"original","desktop":{"x":50,"y":50,"zoom":1},"tablet":{"x":50,"y":50,"zoom":1},"mobile":{"x":50,"y":50,"zoom":1}}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT image_adjustments_public_id_nonempty
    CHECK (length(btrim(cloudinary_public_id)) > 0),
  CONSTRAINT image_adjustments_placement_nonempty
    CHECK (length(btrim(placement_key)) > 0),
  CONSTRAINT image_adjustments_url_https
    CHECK (original_url ~ '^https://res[.]cloudinary[.]com/'),
  CONSTRAINT image_adjustments_json_object
    CHECK (jsonb_typeof(adjustments) = 'object'),
  CONSTRAINT image_adjustments_asset_placement_unique
    UNIQUE (cloudinary_public_id, placement_key)
);

ALTER TABLE public.image_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Image adjustment metadata is publicly readable"
  ON public.image_adjustments
  FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE ALL ON TABLE public.image_adjustments FROM anon, authenticated;
GRANT SELECT ON TABLE public.image_adjustments TO anon, authenticated;
GRANT ALL ON TABLE public.image_adjustments TO service_role;
