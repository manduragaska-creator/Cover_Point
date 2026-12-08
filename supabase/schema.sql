-- Abella / CoverPoint Insurance Appointment Management System
-- Supabase PostgreSQL schema (migrated from SQLite)
-- Safe to run multiple times (idempotent).

CREATE TABLE IF NOT EXISTS public.users (
  id           TEXT PRIMARY KEY,
  email        TEXT UNIQUE NOT NULL,
  password     TEXT NOT NULL,
  name         TEXT NOT NULL,
  title        TEXT,
  color        TEXT NOT NULL DEFAULT '#6161FF',
  avatar       TEXT,
  role         TEXT NOT NULL DEFAULT 'client',
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.advisors (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  title        TEXT NOT NULL,
  bio          TEXT NOT NULL DEFAULT '',
  specialties  TEXT NOT NULL DEFAULT '[]',
  rating       DOUBLE PRECISION NOT NULL DEFAULT 4.8,
  reviews      INTEGER NOT NULL DEFAULT 189,
  color        TEXT NOT NULL DEFAULT '#0E7C66',
  photo        TEXT,
  position     INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.appointments (
  id                 TEXT PRIMARY KEY,
  advisor_id         TEXT NOT NULL REFERENCES public.advisors(id),
  user_id            TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  date               TEXT NOT NULL,
  start_time         TEXT NOT NULL,
  end_time           TEXT NOT NULL,
  first_name         TEXT NOT NULL,
  last_name          TEXT NOT NULL,
  email              TEXT NOT NULL,
  phone              TEXT NOT NULL,
  street             TEXT NOT NULL DEFAULT '',
  city               TEXT NOT NULL DEFAULT '',
  state              TEXT NOT NULL DEFAULT '',
  zip                TEXT NOT NULL DEFAULT '',
  insurance_type     TEXT NOT NULL,
  coverage_duration  TEXT NOT NULL,
  notes              TEXT NOT NULL DEFAULT '',
  status             TEXT NOT NULL DEFAULT 'confirmed',
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.login_attempts (
  email        TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.password_resets (
  email      TEXT PRIMARY KEY,
  code       TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.workspaces (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  plan        TEXT NOT NULL DEFAULT 'free',
  owner_id    TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.workspace_members (
  workspace_id TEXT NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL DEFAULT 'member',
  created_at   TEXT NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.boards (
  id           TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  description  TEXT DEFAULT '',
  icon         TEXT DEFAULT '🗂️',
  color        TEXT NOT NULL DEFAULT '#6161FF',
  type         TEXT NOT NULL DEFAULT 'private',
  position     INTEGER NOT NULL DEFAULT 0,
  created_by   TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.board_members (
  board_id  TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  user_id   TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role      TEXT NOT NULL DEFAULT 'editor',
  PRIMARY KEY (board_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.board_stars (
  board_id   TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (board_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.board_views (
  id         TEXT PRIMARY KEY,
  board_id   TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  type       TEXT NOT NULL DEFAULT 'table',
  settings   TEXT NOT NULL DEFAULT '{}',
  position   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.groups (
  id          TEXT PRIMARY KEY,
  board_id    TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT '#6161FF',
  collapsed   INTEGER NOT NULL DEFAULT 0,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.columns (
  id          TEXT PRIMARY KEY,
  board_id    TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'text',
  settings    TEXT NOT NULL DEFAULT '{}',
  width       INTEGER NOT NULL DEFAULT 180,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.items (
  id           TEXT PRIMARY KEY,
  board_id     TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  group_id     TEXT NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  position     DOUBLE PRECISION NOT NULL DEFAULT 1000,
  color        TEXT,
  created_by   TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.cells (
  item_id    TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  column_id  TEXT NOT NULL REFERENCES public.columns(id) ON DELETE CASCADE,
  value      TEXT,
  text       TEXT,
  PRIMARY KEY (item_id, column_id)
);

CREATE TABLE IF NOT EXISTS public.item_links (
  id         TEXT PRIMARY KEY,
  item_id    TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  linked_id  TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.comments (
  id         TEXT PRIMARY KEY,
  item_id    TEXT NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  user_id    TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.activities (
  id         TEXT PRIMARY KEY,
  board_id   TEXT REFERENCES public.boards(id) ON DELETE CASCADE,
  item_id    TEXT REFERENCES public.items(id) ON DELETE CASCADE,
  user_id    TEXT REFERENCES public.users(id) ON DELETE SET NULL,
  type       TEXT NOT NULL,
  payload    TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  board_id   TEXT REFERENCES public.boards(id) ON DELETE CASCADE,
  item_id    TEXT REFERENCES public.items(id) ON DELETE CASCADE,
  type       TEXT NOT NULL DEFAULT 'mention',
  title      TEXT NOT NULL,
  body       TEXT DEFAULT '',
  read       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.automations (
  id          TEXT PRIMARY KEY,
  board_id    TEXT NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  trigger     TEXT NOT NULL,
  conditions  TEXT NOT NULL DEFAULT '[]',
  actions     TEXT NOT NULL DEFAULT '[]',
  enabled     INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.templates (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT '🗂️',
  color       TEXT NOT NULL DEFAULT '#6161FF',
  accent      TEXT NOT NULL DEFAULT '#00CA72',
  definition  TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

-- Indexes (including all foreign keys for optimal join/cascade performance)
CREATE INDEX IF NOT EXISTS idx_workspaces_owner ON public.workspaces(owner_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_boards_workspace ON public.boards(workspace_id);
CREATE INDEX IF NOT EXISTS idx_boards_created_by ON public.boards(created_by);
CREATE INDEX IF NOT EXISTS idx_board_members_user ON public.board_members(user_id);
CREATE INDEX IF NOT EXISTS idx_board_stars_user ON public.board_stars(user_id);
CREATE INDEX IF NOT EXISTS idx_board_views_board ON public.board_views(board_id);
CREATE INDEX IF NOT EXISTS idx_groups_board ON public.groups(board_id);
CREATE INDEX IF NOT EXISTS idx_columns_board ON public.columns(board_id);
CREATE INDEX IF NOT EXISTS idx_items_board ON public.items(board_id);
CREATE INDEX IF NOT EXISTS idx_items_group ON public.items(group_id);
CREATE INDEX IF NOT EXISTS idx_items_created_by ON public.items(created_by);
CREATE INDEX IF NOT EXISTS idx_cells_column ON public.cells(column_id);
CREATE INDEX IF NOT EXISTS idx_item_links_item ON public.item_links(item_id);
CREATE INDEX IF NOT EXISTS idx_item_links_linked ON public.item_links(linked_id);
CREATE INDEX IF NOT EXISTS idx_comments_item ON public.comments(item_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON public.comments(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_board ON public.activities(board_id);
CREATE INDEX IF NOT EXISTS idx_activities_item ON public.activities(item_id);
CREATE INDEX IF NOT EXISTS idx_activities_user ON public.activities(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_board ON public.notifications(board_id);
CREATE INDEX IF NOT EXISTS idx_notifications_item ON public.notifications(item_id);
CREATE INDEX IF NOT EXISTS idx_automations_board ON public.automations(board_id);
CREATE INDEX IF NOT EXISTS idx_appointments_advisor ON public.appointments(advisor_id, date);
CREATE INDEX IF NOT EXISTS idx_appointments_user ON public.appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON public.users(lower(email));

-- Lock down Supabase PostgREST Data API access by enabling RLS with no public policies.
-- The Express backend connects with the server-side Postgres connection string (BYPASSRLS),
-- preventing direct unauthenticated access via the public anon key.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_stars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cells ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
