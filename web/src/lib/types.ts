export type ID = string;

export interface User {
  id: ID;
  email: string;
  name: string;
  title?: string | null;
  color: string;
  avatar?: string | null;
  role?: string;
}

export interface Workspace {
  id: ID;
  name: string;
  slug: string;
  plan: string;
  owner_id: ID;
  role?: string;
  board_count?: number;
  member_count?: number;
}

export type ColumnType =
  | 'text'
  | 'long_text'
  | 'status'
  | 'person'
  | 'date'
  | 'numbers'
  | 'checkbox'
  | 'dropdown'
  | 'rating'
  | 'link';

export interface StatusLabel {
  title: string;
  color: string;
}

export interface Column {
  id: ID;
  board_id: ID;
  title: string;
  type: ColumnType;
  settings: { labels?: StatusLabel[] };
  width: number;
  position: number;
}

export interface Group {
  id: ID;
  board_id: ID;
  name: string;
  color: string;
  collapsed: number | boolean;
  position: number;
}

export interface Item {
  id: ID;
  board_id: ID;
  group_id: ID;
  name: string;
  position: number;
  color?: string | null;
  created_at: string;
  updated_at: string;
  cells: Record<ID, any>;
  board_name?: string;
  board_color?: string;
}

export interface Board {
  id: ID;
  workspace_id: ID;
  name: string;
  description: string;
  icon: string;
  color: string;
  type: string;
  created_by?: ID | null;
  created_at: string;
  updated_at: string;
  groups: Group[];
  columns: Column[];
  items: Item[];
  members: User[];
  views: BoardView[];
  item_count?: number;
  group_count?: number;
  starred?: number;
}

export interface BoardView {
  id: ID;
  board_id: ID;
  name: string;
  type: string;
  settings: Record<string, any>;
  position: number;
}

export interface Comment {
  id: ID;
  item_id: ID;
  user_id: ID;
  body: string;
  created_at: string;
  user_name?: string;
  user_color?: string;
  user_avatar?: string | null;
}

export interface Activity {
  id: ID;
  board_id: ID | null;
  item_id: ID | null;
  user_id: ID | null;
  type: string;
  payload: Record<string, any>;
  created_at: string;
  user_name?: string;
  user_color?: string;
  board_name?: string;
  item_name?: string;
}

export interface AppNotification {
  id: ID;
  user_id: ID;
  board_id: ID | null;
  item_id: ID | null;
  type: string;
  title: string;
  body: string;
  read: number | boolean;
  created_at: string;
  board_name?: string;
  board_color?: string;
}

export interface Automation {
  id: ID;
  board_id: ID;
  name: string;
  trigger: { type: string; columnId?: string; value?: string };
  conditions: any[];
  actions: any[];
  enabled: number | boolean;
  created_at: string;
}

export interface Template {
  id: ID;
  name: string;
  category: string;
  description: string;
  icon: string;
  color: string;
  accent: string;
}

export interface DashboardData {
  stats: { boards: number; items: number; done: number; overdue: number; members: number };
  statusBreakdown: { label: string; count: number }[];
  workload: { userId: string; count: number; name: string; color: string }[];
  boardProgress: { id: string; name: string; icon: string; color: string; total: number; done: number; percent: number }[];
  activity: Activity[];
  recentItems: {
    id: string;
    name: string;
    board_id: string;
    board_name: string;
    board_color: string;
    updated_at: string;
  }[];
}
