ALTER TABLE public.contact_enquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Visitors can submit contact enquiries"
  ON public.contact_enquiries;
DROP POLICY IF EXISTS "Service role can manage contact enquiries"
  ON public.contact_enquiries;
CREATE POLICY "Service role can manage contact enquiries"
  ON public.contact_enquiries
  FOR ALL
  TO service_role
  USING (true);

REVOKE ALL ON TABLE public.contact_enquiries FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_enquiries TO service_role;