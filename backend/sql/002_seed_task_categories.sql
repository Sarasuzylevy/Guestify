-- 1. Ensure category column exists on both template and user task tables
ALTER TABLE IF EXISTS public.task_templates
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General';

ALTER TABLE IF EXISTS public.user_tasks
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General';

-- 2. Add index to speed up category filtering per user
CREATE INDEX IF NOT EXISTS idx_user_tasks_user_category
  ON public.user_tasks(user_id, category);

-- 3. Seed standardized wedding task templates (idempotent by title)
INSERT INTO public.task_templates (title, category, sort_order)
SELECT v.title, v.category, v.sort_order
FROM (VALUES
  ('Set wedding budget and guest estimate', 'Planning', 1),
  ('Choose wedding date and timeline', 'Planning', 2),
  ('Book ceremony and reception venue', 'Venue', 3),
  ('Confirm seating layout and floor plan', 'Venue', 4),
  ('Select catering menu and schedule tasting', 'Catering', 5),
  ('Finalize dietary accommodations and bar package', 'Catering', 6),
  ('Reserve photographer and videographer', 'Photography', 7),
  ('Create shot list for family and couple photos', 'Photography', 8),
  ('Choose wedding dress and suit attire', 'Attire', 9),
  ('Schedule final fittings and alterations', 'Attire', 10),
  ('Book DJ or live band', 'Music', 11),
  ('Build ceremony and reception playlist', 'Music', 12),
  ('Send save-the-date invitations', 'Invitations', 13),
  ('Collect RSVPs and finalize headcount', 'Invitations', 14)
) AS v(title, category, sort_order)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.task_templates t
  WHERE t.title = v.title
);
