import { get, run, now, uid, initDb, closeDb } from './db.js';
import { hashPassword, comparePassword } from './auth.js';
import { createBoard, DEFAULT_STATUS_LABELS } from './boardFactory.js';
import { uniqueSlug, logActivity, notify } from './util.js';

export const TEMPLATES = [
  {
    id: 'tpl_software',
    name: 'Software Development',
    category: 'Development',
    description: 'Sprint board with status, priority, story points, due dates and engineers.',
    icon: '💻',
    color: '#6161FF',
    accent: '#00CA72',
    definition: {
      groups: [
        { name: 'Backlog', color: '#C4C4C4' },
        { name: 'In progress', color: '#FDAB3D' },
        { name: 'Code review', color: '#A25DDC' },
        { name: 'Done', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        {
          title: 'Priority',
          type: 'dropdown',
          settings: {
            labels: [
              { title: 'Urgent', color: '#E2445C' },
              { title: 'High', color: '#FF642E' },
              { title: 'Medium', color: '#FDAB3D' },
              { title: 'Low', color: '#C4C4C4' },
            ],
          },
        },
        { title: 'Owner', type: 'person' },
        { title: 'Due date', type: 'date' },
        { title: 'Story points', type: 'numbers' },
        { title: 'Blocked', type: 'checkbox' },
      ],
      items: [],
    },
  },
  {
    id: 'tpl_marketing',
    name: 'Marketing Campaign',
    category: 'Marketing',
    description: 'Track channels, budgets, copy, launch dates and campaign results.',
    icon: '📣',
    color: '#FF642E',
    accent: '#FDAB3D',
    definition: {
      groups: [
        { name: 'Ideas', color: '#A25DDC' },
        { name: 'In production', color: '#FDAB3D' },
        { name: 'Live', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        {
          title: 'Channel',
          type: 'dropdown',
          settings: {
            labels: [
              { title: 'Email', color: '#6161FF' },
              { title: 'Social', color: '#037DA4' },
              { title: 'Paid', color: '#FF642E' },
              { title: 'Web', color: '#00CA72' },
            ],
          },
        },
        { title: 'Budget', type: 'numbers' },
        { title: 'Launch date', type: 'date' },
        { title: 'Copy', type: 'long_text' },
      ],
      items: [],
    },
  },
  {
    id: 'tpl_crm',
    name: 'Sales Pipeline',
    category: 'Sales',
    description: 'A deal pipeline with value, probability, close date and next steps.',
    icon: '💰',
    color: '#00CA72',
    accent: '#6161FF',
    definition: {
      groups: [
        { name: 'New lead', color: '#037DA4' },
        { name: 'Meeting', color: '#6161FF' },
        { name: 'Proposal', color: '#FDAB3D' },
        { name: 'Won', color: '#00CA72' },
      ],
      columns: [
        {
          title: 'Stage',
          type: 'status',
          settings: {
            labels: [
              { title: 'New lead', color: '#037DA4' },
              { title: 'Meeting', color: '#6161FF' },
              { title: 'Proposal', color: '#FDAB3D' },
              { title: 'Won', color: '#00CA72' },
            ],
          },
        },
        { title: 'Value', type: 'numbers' },
        { title: 'Owner', type: 'person' },
        { title: 'Close date', type: 'date' },
        { title: 'Next step', type: 'text' },
      ],
      items: [],
    },
  },
  {
    id: 'tpl_kanban',
    name: 'Simple Kanban',
    category: 'General',
    description: 'The classic to-do / doing / done board with owners and deadlines.',
    icon: '🗂️',
    color: '#6161FF',
    accent: '#FDAB3D',
    definition: {
      groups: [
        { name: 'To do', color: '#C4C4C4' },
        { name: 'Doing', color: '#FDAB3D' },
        { name: 'Done', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        { title: 'Owner', type: 'person' },
        { title: 'Due date', type: 'date' },
      ],
      items: [],
    },
  },
  {
    id: 'tpl_content',
    name: 'Content Calendar',
    category: 'Marketing',
    description: 'Plan every post across channels with publish dates and approvals.',
    icon: '🗓️',
    color: '#A25DDC',
    accent: '#FF642E',
    definition: {
      groups: [
        { name: 'Draft', color: '#C4C4C4' },
        { name: 'In review', color: '#FDAB3D' },
        { name: 'Approved', color: '#6161FF' },
        { name: 'Published', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        { title: 'Publish date', type: 'date' },
        { title: 'Author', type: 'person' },
        { title: 'Caption', type: 'long_text' },
        { title: 'Engagement', type: 'rating' },
      ],
      items: [],
    },
  },
  {
    id: 'tpl_hiring',
    name: 'Hiring Pipeline',
    category: 'HR',
    description: 'Move candidates from application to offer with scorecards.',
    icon: '🧑‍💼',
    color: '#037DA4',
    accent: '#00CA72',
    definition: {
      groups: [
        { name: 'Applied', color: '#C4C4C4' },
        { name: 'Screening', color: '#6161FF' },
        { name: 'Interview', color: '#FDAB3D' },
        { name: 'Offer', color: '#00CA72' },
      ],
      columns: [
        { title: 'Stage', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        { title: 'Match score', type: 'rating' },
        { title: 'Recruiter', type: 'person' },
        { title: 'Interview date', type: 'date' },
        { title: 'Portfolio', type: 'link' },
      ],
      items: [],
    },
  },
];

async function upsertTemplates() {
  for (const t of TEMPLATES) {
    const existing = await get('SELECT id FROM templates WHERE id = ?', [t.id]);
    if (existing) {
      await run(
        'UPDATE templates SET name = ?, category = ?, description = ?, icon = ?, color = ?, accent = ?, definition = ? WHERE id = ?',
        [t.name, t.category, t.description, t.icon, t.color, t.accent, JSON.stringify(t.definition), t.id]
      );
    } else {
      await run(
        'INSERT INTO templates (id, name, category, description, icon, color, accent, definition, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [t.id, t.name, t.category, t.description, t.icon, t.color, t.accent, JSON.stringify(t.definition), now()]
      );
    }
  }
}

/* ------------------------------- demo data -------------------------------- */

const iso = (daysFromNow, hour = 12) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/** The demo account's public profile. Kept in sync for existing databases too. */
export const DEMO_USER = {
  email: 'demo@abella.io',
  name: 'Alvin Kyle Abella',
  title: 'Head of Product',
  color: '#6161FF',
};

/**
 * Every seeded person can sign in with the same password, and each one holds a
 * different workspace role so the permission model can be exercised.
 */
export const DEMO_PASSWORD = 'demo1234';

export const DEMO_ACCOUNTS = [
  { email: 'demo@abella.io', name: 'Alvin Kyle Abella', title: 'Head of Product', color: '#6161FF', role: 'admin' },
  { email: 'mia@abella.io', name: 'Mia Chen', title: 'Design Lead', color: '#FF642E', role: 'admin' },
  { email: 'tom@abella.io', name: 'Tom Bauer', title: 'Engineer', color: '#00CA72', role: 'member' },
  { email: 'sara@abella.io', name: 'Sara Klein', title: 'Marketing Lead', color: '#A25DDC', role: 'member' },
  { email: 'leo@abella.io', name: 'Leo Martins', title: 'Account Executive', color: '#037DA4', role: 'member' },
  { email: 'nina@abella.io', name: 'Nina Patel', title: 'People Ops', color: '#E2445C', role: 'viewer' },
];

/** CoverPoint sign-in accounts. The role decides what the app shows after login. */
export const COVERPOINT_ACCOUNTS = [
  { email: 'client@coverpoint.com', password: 'client123', name: 'Alvin Abella', title: 'Client', color: '#0E7C66', role: 'client' },
  { email: 'underwriter@coverpoint.com', password: 'uw123', name: 'Mia Chen', title: 'Underwriter', color: '#2563EB', role: 'underwriter' },
  { email: 'admin@coverpoint.com', password: 'admin123', name: 'Admin User', title: 'Administrator', color: '#0B2239', role: 'admin' },
];

export const ADVISORS = [
  {
    id: 'adv_david_chen',
    name: 'David Chen',
    title: 'Health Insurance Advisor',
    bio: 'Guides individuals and families through health plan options, open enrollment and Medicare transitions.',
    specialties: ['Health plans', 'Medicare', 'Families'],
    rating: 4.8,
    reviews: 189,
    color: '#0E7C66',
    position: 0,
  },
  {
    id: 'adv_sarah_mitchell',
    name: 'Sarah Mitchell',
    title: 'Commercial Lines Advisor',
    bio: 'Helps small businesses protect their teams, property and operations with the right commercial coverage.',
    specialties: ['Business', 'Liability', 'Workers comp'],
    rating: 4.8,
    reviews: 189,
    color: '#2563EB',
    position: 1,
  },
  {
    id: 'adv_maria_santos',
    name: 'Maria Santos',
    title: 'Property & Casualty Expert',
    bio: 'Specialises in home, auto and umbrella policies that keep everyday life and assets protected.',
    specialties: ['Home', 'Auto', 'Umbrella'],
    rating: 4.8,
    reviews: 189,
    color: '#B45309',
    position: 2,
  },
];

async function seedCoverPoint() {
  const ts = now();

  for (const account of COVERPOINT_ACCOUNTS) {
    const existing = await get('SELECT * FROM users WHERE lower(email) = lower(?)', [account.email]);
    if (existing) {
      await run('UPDATE users SET name = ?, title = ?, color = ?, role = ? WHERE id = ?', [
        account.name,
        account.title,
        account.color,
        account.role,
        existing.id,
      ]);
      if (!comparePassword(account.password, existing.password)) {
        await run('UPDATE users SET password = ? WHERE id = ?', [hashPassword(account.password), existing.id]);
      }
    } else {
      await run(
        'INSERT INTO users (id, email, password, name, title, color, avatar, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [uid('usr'), account.email, hashPassword(account.password), account.name, account.title, account.color, null, account.role, ts]
      );
    }
  }

  for (const advisor of ADVISORS) {
    const existing = await get('SELECT id FROM advisors WHERE id = ?', [advisor.id]);
    const values = [
      advisor.name,
      advisor.title,
      advisor.bio,
      JSON.stringify(advisor.specialties),
      advisor.rating,
      advisor.reviews,
      advisor.color,
      advisor.photo || null,
      advisor.position,
    ];
    if (existing) {
      await run(
        `UPDATE advisors SET name = ?, title = ?, bio = ?, specialties = ?, rating = ?, reviews = ?,
           color = ?, photo = ?, position = ? WHERE id = ?`,
        [...values, advisor.id]
      );
    } else {
      await run(
        `INSERT INTO advisors (id, name, title, bio, specialties, rating, reviews, color, photo, position, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [advisor.id, ...values, ts]
      );
    }
  }
}

async function syncDemoUser() {
  const demo = await get('SELECT id FROM users WHERE email = ?', [DEMO_USER.email]);
  if (!demo) return;
  await run('UPDATE users SET name = ?, title = ?, color = ? WHERE id = ?', [
    DEMO_USER.name,
    DEMO_USER.title,
    DEMO_USER.color,
    demo.id,
  ]);
}

/**
 * Keeps the demo workspace's roster and roles in step with DEMO_ACCOUNTS.
 * Only touches the seeded workspace so real workspaces are never overwritten.
 */
async function syncRoles() {
  const ws = await get('SELECT id FROM workspaces WHERE slug = ?', ['acme-studio']);
  if (!ws) return;
  for (const account of DEMO_ACCOUNTS) {
    const user = await get('SELECT id FROM users WHERE email = ?', [account.email]);
    if (!user) continue;
    await run('UPDATE users SET name = ?, title = ?, color = ? WHERE id = ?', [
      account.name,
      account.title,
      account.color,
      user.id,
    ]);
    await run(
      'INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?) ' +
        'ON CONFLICT(workspace_id, user_id) DO UPDATE SET role = excluded.role',
      [ws.id, user.id, account.role, now()]
    );
  }
}

async function seedDemo() {
  const existing = await get('SELECT id FROM users WHERE email = ?', ['demo@abella.io']);
  if (existing) return;

  const ts = now();
  const mkUser = async (email, name, title, color) => {
    const id = uid('usr');
    await run(
      'INSERT INTO users (id, email, password, name, title, color, avatar, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, email, hashPassword('demo1234'), name, title, color, null, ts]
    );
    return { id, name, email, color, title };
  };

  const alex = await mkUser(DEMO_USER.email, DEMO_USER.name, DEMO_USER.title, DEMO_USER.color);
  const mia = await mkUser('mia@abella.io', 'Mia Chen', 'Design Lead', '#FF642E');
  const tom = await mkUser('tom@abella.io', 'Tom Bauer', 'Engineer', '#00CA72');
  const sara = await mkUser('sara@abella.io', 'Sara Klein', 'Marketing Lead', '#A25DDC');
  const leo = await mkUser('leo@abella.io', 'Leo Martins', 'Account Executive', '#037DA4');
  const nina = await mkUser('nina@abella.io', 'Nina Patel', 'People Ops', '#E2445C');

  const wsId = uid('wsp');
  const wsSlug = await uniqueSlug('Abella Studio');
  await run('INSERT INTO workspaces (id, name, slug, plan, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
    wsId,
    'Abella Studio',
    wsSlug,
    'pro',
    alex.id,
    ts,
  ]);
  const members = [alex, mia, tom, sara, leo, nina];
  const roleOf = (email) => DEMO_ACCOUNTS.find((a) => a.email === email)?.role || 'member';
  for (const m of members) {
    await run('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)', [
      wsId,
      m.id,
      roleOf(m.email),
      ts,
    ]);
  }

  /* Board 1: Website Redesign */
  const b1 = await createBoard({
    workspaceId: wsId,
    name: 'Website Redesign',
    description: 'Rebuild of the marketing site with a new IA, design system and content.',
    icon: '🎨',
    color: '#FF642E',
    createdBy: alex.id,
    memberIds: members.map((m) => m.id),
    definition: {
      groups: [
        { name: 'Discovery', color: '#A25DDC' },
        { name: 'Design', color: '#FDAB3D' },
        { name: 'Build', color: '#6161FF' },
        { name: 'Shipped', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        { title: 'Owner', type: 'person' },
        { title: 'Due date', type: 'date' },
        {
          title: 'Priority',
          type: 'dropdown',
          settings: {
            labels: [
              { title: 'Critical', color: '#E2445C' },
              { title: 'High', color: '#FF642E' },
              { title: 'Medium', color: '#FDAB3D' },
              { title: 'Low', color: '#C4C4C4' },
            ],
          },
        },
        { title: 'Effort (days)', type: 'numbers' },
        { title: 'Blocked', type: 'checkbox' },
        { title: 'Notes', type: 'long_text' },
      ],
      items: [
        { group: 0, name: 'Interview 5 customers about their workflow', values: { Status: 'Done', Owner: [alex.id], 'Due date': iso(-12), Priority: 'High', 'Effort (days)': 3, Blocked: false, Notes: 'Top pain point: handoff between design and engineering breaks down.' } },
        { group: 0, name: 'Audit competitor landing pages', values: { Status: 'Done', Owner: [sara.id], 'Due date': iso(-9), Priority: 'Medium', 'Effort (days)': 2, Blocked: false, Notes: 'Captured 14 teardowns in the shared drive.' } },
        { group: 0, name: 'Define information architecture', values: { Status: 'Working on it', Owner: [mia.id], 'Due date': iso(-2), Priority: 'Critical', 'Effort (days)': 4, Blocked: false, Notes: 'Draft sitemap is ready for review.' } },
        { group: 1, name: 'Create the new design system', values: { Status: 'Working on it', Owner: [mia.id], 'Due date': iso(4), Priority: 'Critical', 'Effort (days)': 8, Blocked: false, Notes: 'Tokens, typography and 40 components.' } },
        { group: 1, name: 'Design the pricing page', values: { Status: 'Working on it', Owner: [mia.id], 'Due date': iso(6), Priority: 'High', 'Effort (days)': 3, Blocked: false } },
        { group: 1, name: 'High-fidelity homepage mockups', values: { Status: 'Not started', Owner: [mia.id], 'Due date': iso(9), Priority: 'High', 'Effort (days)': 5, Blocked: true, Notes: 'Waiting on final copy from marketing.' } },
        { group: 2, name: 'Set up the component library in React', values: { Status: 'Working on it', Owner: [tom.id], 'Due date': iso(12), Priority: 'High', 'Effort (days)': 6, Blocked: false } },
        { group: 2, name: 'Migrate the blog templates', values: { Status: 'Not started', Owner: [tom.id], 'Due date': iso(18), Priority: 'Medium', 'Effort (days)': 4, Blocked: false } },
        { group: 2, name: 'Implement the new navigation', values: { Status: 'Stuck', Owner: [tom.id], 'Due date': iso(3), Priority: 'Critical', 'Effort (days)': 2, Blocked: true, Notes: 'Legal review needed on the cookie banner wording.' } },
        { group: 3, name: 'Ship the new blog', values: { Status: 'Done', Owner: [tom.id], 'Due date': iso(-3), Priority: 'Medium', 'Effort (days)': 3, Blocked: false } },
        { group: 3, name: 'Release the new brand guidelines', values: { Status: 'Done', Owner: [mia.id], 'Due date': iso(-6), Priority: 'Low', 'Effort (days)': 2, Blocked: false } },
      ],
    },
  });

  /* Board 2: Q1 Content Calendar */
  const b2 = await createBoard({
    workspaceId: wsId,
    name: 'Q1 Content Calendar',
    description: 'Every channel, every week, planned, reviewed and published.',
    icon: '🗓️',
    color: '#A25DDC',
    createdBy: sara.id,
    memberIds: members.map((m) => m.id),
    definition: {
      groups: [
        { name: 'Draft', color: '#C4C4C4' },
        { name: 'In review', color: '#FDAB3D' },
        { name: 'Approved', color: '#6161FF' },
        { name: 'Published', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        { title: 'Publish date', type: 'date' },
        { title: 'Author', type: 'person' },
        {
          title: 'Channel',
          type: 'dropdown',
          settings: {
            labels: [
              { title: 'Blog', color: '#6161FF' },
              { title: 'LinkedIn', color: '#037DA4' },
              { title: 'Instagram', color: '#FF642E' },
              { title: 'Newsletter', color: '#00CA72' },
            ],
          },
        },
        { title: 'Engagement', type: 'rating' },
        { title: 'Caption', type: 'long_text' },
      ],
      items: [
        { group: 0, name: 'The future of async work', values: { Status: 'Working on it', 'Publish date': iso(5), Author: [sara.id], Channel: 'Blog', Engagement: 4, Caption: 'Long-form piece on why we build software that respects focus time.' } },
        { group: 0, name: 'Behind the scenes: our design sprint', values: { Status: 'Not started', 'Publish date': iso(11), Author: [mia.id], Channel: 'Instagram', Engagement: 3 } },
        { group: 1, name: 'Customer story: Northwind', values: { Status: 'Working on it', 'Publish date': iso(2), Author: [sara.id], Channel: 'LinkedIn', Engagement: 5, Caption: 'How Northwind shipped 3x faster with Abella.' } },
        { group: 2, name: 'Q1 product roundup', values: { Status: 'Done', 'Publish date': iso(-2), Author: [alex.id], Channel: 'Newsletter', Engagement: 5 } },
        { group: 3, name: 'January product update', values: { Status: 'Done', 'Publish date': iso(-30), Author: [alex.id], Channel: 'Blog', Engagement: 4 } },
      ],
    },
  });

  /* Board 3: Sales Pipeline */
  const b3 = await createBoard({
    workspaceId: wsId,
    name: 'Sales Pipeline',
    description: 'Open opportunities, owners, values and close dates.',
    icon: '💰',
    color: '#00CA72',
    createdBy: leo.id,
    memberIds: members.map((m) => m.id),
    definition: {
      groups: [
        { name: 'New lead', color: '#037DA4' },
        { name: 'Meeting', color: '#6161FF' },
        { name: 'Proposal', color: '#FDAB3D' },
        { name: 'Won', color: '#00CA72' },
      ],
      columns: [
        {
          title: 'Stage',
          type: 'status',
          settings: {
            labels: [
              { title: 'New lead', color: '#037DA4' },
              { title: 'Meeting', color: '#6161FF' },
              { title: 'Proposal', color: '#FDAB3D' },
              { title: 'Won', color: '#00CA72' },
            ],
          },
        },
        { title: 'Value', type: 'numbers' },
        { title: 'Owner', type: 'person' },
        { title: 'Close date', type: 'date' },
        { title: 'Next step', type: 'text' },
      ],
      items: [
        { group: 0, name: 'Northwind Logistics', values: { Stage: 'New lead', Value: 24000, Owner: [leo.id], 'Close date': iso(21), 'Next step': 'Send intro deck' } },
        { group: 1, name: 'Vertex Health', values: { Stage: 'Meeting', Value: 58000, Owner: [leo.id], 'Close date': iso(14), 'Next step': 'Technical deep dive' } },
        { group: 2, name: 'Halcyon Media', values: { Stage: 'Proposal', Value: 126000, Owner: [alex.id], 'Close date': iso(7), 'Next step': 'Legal redlines' } },
        { group: 3, name: 'Brightline Retail', values: { Stage: 'Won', Value: 84000, Owner: [leo.id], 'Close date': iso(-8), 'Next step': 'Kick-off call' } },
      ],
    },
  });

  /* Board 4: Team Rituals */
  await createBoard({
    workspaceId: wsId,
    name: 'Team Rituals',
    description: 'Recurring team processes, from standups to retros.',
    icon: '🔄',
    color: '#037DA4',
    createdBy: nina.id,
    memberIds: members.map((m) => m.id),
    definition: {
      groups: [
        { name: 'This week', color: '#6161FF' },
        { name: 'Next week', color: '#C4C4C4' },
        { name: 'Always on', color: '#00CA72' },
      ],
      columns: [
        { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
        { title: 'Owner', type: 'person' },
        {
          title: 'Recurrence',
          type: 'dropdown',
          settings: {
            labels: [
              { title: 'Daily', color: '#E2445C' },
              { title: 'Weekly', color: '#FDAB3D' },
              { title: 'Bi-weekly', color: '#6161FF' },
              { title: 'Monthly', color: '#C4C4C4' },
            ],
          },
        },
        { title: 'Link', type: 'link' },
      ],
      items: [
        { group: 0, name: 'Monday standup', values: { Status: 'Done', Owner: [alex.id], Recurrence: 'Weekly', Link: { text: 'Meet', url: 'https://meet.google.com' } } },
        { group: 0, name: 'Design critique', values: { Status: 'Working on it', Owner: [mia.id], Recurrence: 'Weekly' } },
        { group: 1, name: 'Sprint planning', values: { Status: 'Not started', Owner: [tom.id], Recurrence: 'Bi-weekly' } },
        { group: 2, name: 'All-hands', values: { Status: 'Not started', Owner: [nina.id], Recurrence: 'Monthly' } },
        { group: 2, name: 'Incident retro', values: { Status: 'Done', Owner: [tom.id], Recurrence: 'Monthly' } },
      ],
    },
  });

  // Seed activity + comments
  const item = await get('SELECT * FROM items WHERE board_id = ? LIMIT 1', [b1]);
  const b3Item = await get('SELECT id FROM items WHERE board_id = ? LIMIT 1', [b3]);

  await run('INSERT INTO comments (id, item_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)', [
    uid('cmt'), item.id, mia.id, 'Customer interviews are done, summary is in the doc.', iso(-11),
  ]);
  await run('INSERT INTO comments (id, item_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)', [
    uid('cmt'), item.id, alex.id, 'Amazing, this unblocks the IA work. Let’s go.', iso(-10),
  ]);
  await logActivity({ boardId: b1, userId: alex.id, type: 'board_created', payload: { name: 'Website Redesign' }, createdAt: iso(-20) });
  await logActivity({ boardId: b1, itemId: item.id, userId: mia.id, type: 'cell_updated', payload: { column: 'Status', value: 'Done' } });
  await logActivity({ boardId: b2, userId: sara.id, type: 'item_created', payload: { name: 'Customer story: Northwind' } });
  await logActivity({ boardId: b3, itemId: b3Item.id, userId: leo.id, type: 'cell_updated', payload: { column: 'Stage', value: 'Proposal' } });

  // Notifications for Alex
  await notify({ userId: alex.id, boardId: b3, itemId: b3Item.id, type: 'status_change', title: 'Leo moved "Halcyon Media" to Proposal', body: 'Stage -> Proposal' });
  await notify({ userId: alex.id, boardId: b2, type: 'comment', title: 'Sara mentioned you', body: 'Can you review the Q1 roundup copy?' });

  // Automations
  const statusCol = await get("SELECT * FROM columns WHERE board_id = ? AND type = 'status' LIMIT 1", [b1]);
  const doneGroup = await get("SELECT * FROM groups WHERE board_id = ? AND name = 'Shipped'", [b1]);
  await run(
    'INSERT INTO automations (id, board_id, name, trigger, conditions, actions, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
    [
      uid('aut'), b1, 'Move done items to Shipped',
      JSON.stringify({ type: 'status_change', columnId: statusCol.id, value: 'Done' }),
      '[]',
      JSON.stringify([{ type: 'move_group', groupId: doneGroup.id }]),
      ts,
    ]
  );
  await run(
    'INSERT INTO automations (id, board_id, name, trigger, conditions, actions, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
    [
      uid('aut'), b1, 'Notify the channel when an item is blocked',
      JSON.stringify({ type: 'status_change', columnId: statusCol.id, value: 'Stuck' }),
      '[]',
      JSON.stringify([{ type: 'notify', title: 'An item is stuck', body: 'Check the board.' }]),
      ts,
    ]
  );

  console.log('  Seeded demo workspace "Abella Studio" -> demo@abella.io / demo1234');
}

/** Renames the seeded demo workspace for databases created before the rename. */
async function syncWorkspaceName() {
  await run("UPDATE workspaces SET name = 'Abella Studio' WHERE name = 'Acme Studio'");
}

export async function ensureSeed() {
  await upsertTemplates();
  await seedDemo();
  await syncDemoUser();
  await syncRoles();
  await syncWorkspaceName();
  await seedCoverPoint();
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  initDb()
    .then(() => ensureSeed())
    .then(() => {
      console.log('  Templates + demo data ready.');
      return closeDb();
    })
    .catch((err) => {
      console.error('[seed] failed:', err);
      process.exit(1);
    });
}
