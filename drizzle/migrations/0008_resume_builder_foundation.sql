CREATE TABLE public.user_resumes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 title text NOT NULL DEFAULT 'Untitled resume' CHECK (char_length(title) BETWEEN 1 AND 120),
 template_id text NOT NULL DEFAULT 'classic-professional',
 content_json jsonb NOT NULL DEFAULT '{}'::jsonb,
 design_json jsonb NOT NULL DEFAULT '{}'::jsonb,
 version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_resumes TO authenticated;
GRANT ALL ON public.user_resumes TO service_role;
ALTER TABLE public.user_resumes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own resumes select" ON public.user_resumes FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Own resumes insert" ON public.user_resumes FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own resumes update" ON public.user_resumes FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own resumes delete" ON public.user_resumes FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE INDEX user_resumes_owner_updated ON public.user_resumes (user_id, updated_at DESC);
CREATE TRIGGER user_resumes_touch BEFORE UPDATE ON public.user_resumes FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();