-- 1. Ensure user-owned tables carry a non-null owner user_id referencing users(id) (integer)
CREATE TABLE IF NOT EXISTS public.task_templates (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.user_tasks (
  id BIGSERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_tasks_user_id ON public.user_tasks(user_id);

-- 2. Only touch guests if the table already exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'guests'
  ) THEN
    EXECUTE 'ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS user_id INT REFERENCES public.users(id) ON DELETE CASCADE';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_guests_user_id ON public.guests(user_id)';
    EXECUTE 'ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;

-- 3. Enable Row Level Security (RLS) on user_tasks
ALTER TABLE public.user_tasks ENABLE ROW LEVEL SECURITY;
