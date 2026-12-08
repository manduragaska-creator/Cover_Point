/**
 * Recreates the "Team Rituals" board. Used when a board is deleted while
 * testing delete permissions.
 */
import { get, all, closeDb } from '../server/src/db.js';
import { createBoard } from '../server/src/boardFactory.js';

const ws = await get('SELECT * FROM workspaces WHERE slug = ?', ['abella-studio']);
if (!ws) {
  console.log('No demo workspace found. Run npm run seed first.');
  await closeDb();
  process.exit(1);
}

const existing = await get('SELECT id FROM boards WHERE workspace_id = ? AND name = ?', [ws.id, 'Team Rituals']);
if (existing) {
  console.log('Team Rituals already exists, nothing to do.');
  await closeDb();
  process.exit(0);
}

const uidOf = async (email) => (await get('SELECT id FROM users WHERE email = ?', [email]))?.id;
const alex = await uidOf('demo@abella.io');
const mia = await uidOf('mia@abella.io');
const tom = await uidOf('tom@abella.io');
const nina = await uidOf('nina@abella.io');

const memberRows = await all('SELECT user_id FROM workspace_members WHERE workspace_id = ?', [ws.id]);
const boardId = await createBoard({
  workspaceId: ws.id,
  name: 'Team Rituals',
  description: 'Recurring team processes, from standups to retros.',
  icon: '🔄',
  color: '#037DA4',
  createdBy: nina,
  memberIds: memberRows.map((m) => m.user_id),
  definition: {
    groups: [
      { name: 'This week', color: '#6161FF' },
      { name: 'Next week', color: '#C4C4C4' },
      { name: 'Always on', color: '#00C875' },
    ],
    columns: [
      {
        title: 'Status',
        type: 'status',
        settings: {
          labels: [
            { title: 'Working on it', color: '#FDAB3D' },
            { title: 'Done', color: '#00CA72' },
            { title: 'Stuck', color: '#E2445C' },
            { title: 'Not started', color: '#C4C4C4' },
          ],
        },
      },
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
      {
        group: 0,
        name: 'Monday standup',
        values: {
          Status: 'Done',
          Owner: [alex],
          Recurrence: 'Weekly',
          Link: { text: 'Meet', url: 'https://meet.google.com' },
        },
      },
      { group: 0, name: 'Design critique', values: { Status: 'Working on it', Owner: [mia], Recurrence: 'Weekly' } },
      { group: 1, name: 'Sprint planning', values: { Status: 'Not started', Owner: [tom], Recurrence: 'Bi-weekly' } },
      { group: 2, name: 'All-hands', values: { Status: 'Not started', Owner: [nina], Recurrence: 'Monthly' } },
      { group: 2, name: 'Incident retro', values: { Status: 'Done', Owner: [tom], Recurrence: 'Monthly' } },
    ],
  },
});

console.log('Restored Team Rituals:', boardId);
await closeDb();
