import { useState, useRef } from 'react';
import {
  ChevronRight,
  Plus,
  MoreHorizontal,
  Trash2,
  Pencil,
  GripVertical,
  Copy,
  ArrowUpDown,
} from 'lucide-react';
import { CellDisplay, CellEditor, COLUMN_ICONS } from './Cells';
import { Menu, MenuItem, MenuSeparator, IconButton } from '../ui';
import { cn } from '../../lib/utils';
import type { Board, Column, Group, Item, User } from '../../lib/types';

interface Props {
  board: Board;
  groups: Group[];
  columns: Column[];
  items: Item[];
  members: User[];
  onOpenItem: (item: Item) => void;
  onCellChange: (itemId: string, columnId: string, value: any) => void;
  onAddItem: (groupId: string, name?: string) => void;
  onAddGroup: () => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onAddColumn: () => void;
  onRenameColumn: (columnId: string, title: string) => void;
  onDeleteColumn: (columnId: string) => void;
  onMoveItem: (itemId: string, groupId: string) => void;
  /** Viewers get a read only board: no adding, editing or deleting. */
  readOnly?: boolean;
}

export function TableView({
  board,
  groups,
  columns,
  items,
  members,
  onOpenItem,
  onCellChange,
  onAddItem,
  onAddGroup,
  onRenameGroup,
  onDeleteGroup,
  onAddColumn,
  onRenameColumn,
  onDeleteColumn,
  onMoveItem,
  readOnly = false,
}: Props) {
  const [editing, setEditing] = useState<{ itemId: string; columnId: string; anchor: HTMLElement } | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const addInputRef = useRef<HTMLInputElement>(null);

  const itemsByGroup = (g: Group): Item[] =>
    (g as any).items ?? items.filter((i: Item) => i.group_id === g.id);

  const submitNewItem = (groupId: string) => {
    const name = newItemName.trim();
    if (!name) {
      setAddingTo(null);
      return;
    }
    onAddItem(groupId, name);
    setNewItemName('');
    setAddingTo(null);
  };

  return (
    <div className="min-w-max">
      {/* header */}
      <div
        className="sticky top-0 z-20 flex items-stretch border-b border-ink-200 bg-white"
        style={{ minWidth: 320 + columns.reduce((a, c) => a + c.width, 0) }}
      >
        <div className="sticky left-0 z-10 flex w-[320px] shrink-0 items-center gap-2 border-r border-ink-200 bg-white px-3 py-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Item</span>
        </div>
        {columns.map((col) => {
          const Icon = COLUMN_ICONS[col.type] || COLUMN_ICONS.text;
          return (
            <div
              key={col.id}
              className="group/col flex shrink-0 items-center gap-1.5 border-r border-ink-100 px-3 py-2.5"
              style={{ width: col.width }}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-ink-400" />
              <span className="truncate text-[11.5px] font-bold uppercase tracking-wider text-ink-500">{col.title}</span>
              {!readOnly && (
                <Menu
                  align="right"
                  width="w-44"
                  trigger={({ toggle }) => (
                    <button
                      onClick={toggle}
                      className="ml-auto opacity-0 transition-opacity hover:text-ink-700 focus:opacity-100 group-hover/col:opacity-100"
                      aria-label="Column options"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                  )}
                >
                  {(close) => (
                    <>
                      <MenuItem
                        onClick={() => {
                          close();
                          const name = window.prompt('Rename column', col.title);
                          if (name) onRenameColumn(col.id, name);
                        }}
                        icon={<Pencil className="h-4 w-4" />}
                      >
                        Rename column
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          close();
                          onDeleteColumn(col.id);
                        }}
                        danger
                        icon={<Trash2 className="h-4 w-4" />}
                      >
                        Delete column
                      </MenuItem>
                    </>
                  )}
                </Menu>
              )}
            </div>
          );
        })}
        {!readOnly && (
          <button
            onClick={onAddColumn}
            className="flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[12px] font-bold text-ink-400 transition-colors hover:bg-ink-50 hover:text-brand-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add column
          </button>
        )}
      </div>

      {/* groups */}
      {groups.map((group) => {
        const groupItems = itemsByGroup(group);
        const isCollapsed = collapsed[group.id];
        const isDropTarget = dropTarget === group.id;

        return (
          <div key={group.id}>
            {/* group header */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDropTarget(group.id);
              }}
              onDragLeave={() => setDropTarget((t) => (t === group.id ? null : t))}
              onDrop={(e) => {
                e.preventDefault();
                setDropTarget(null);
                const itemId = e.dataTransfer.getData('text/plain');
                if (itemId) onMoveItem(itemId, group.id);
                setDragId(null);
              }}
              className={cn(
                'sticky left-0 flex h-11 items-center gap-2 border-b border-ink-200 bg-ink-50/95 px-3 backdrop-blur transition-colors',
                isDropTarget && 'bg-brand-50'
              )}
              style={{ minWidth: 320 + columns.reduce((a, c) => a + c.width, 0) }}
            >
              <button
                onClick={() => setCollapsed((c) => ({ ...c, [group.id]: !c[group.id] }))}
                className="flex h-5 w-5 items-center justify-center rounded-md text-ink-500 hover:bg-ink-200"
                aria-label={isCollapsed ? 'Expand group' : 'Collapse group'}
              >
                <ChevronRight className={cn('h-4 w-4 transition-transform', !isCollapsed && 'rotate-90')} />
              </button>
              <span className="h-3 w-3 rounded-[3px]" style={{ background: group.color }} />
              <span className="text-[13.5px] font-bold text-ink-800">{group.name}</span>
              <span className="rounded-full bg-ink-200 px-1.5 py-0.5 text-[11px] font-bold text-ink-600">
                {groupItems.length}
              </span>

              {!readOnly && (
                <button
                  onClick={() => {
                    setAddingTo(group.id);
                    setTimeout(() => addInputRef.current?.focus(), 20);
                  }}
                  className="ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-semibold text-ink-500 opacity-0 transition-opacity hover:bg-ink-200 hover:text-ink-900 focus:opacity-100 group-hover:opacity-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add item
                </button>
              )}

              {!readOnly && (
                <Menu
                  align="right"
                  width="w-48"
                  trigger={({ toggle }) => (
                    <button
                      onClick={toggle}
                      className="ml-auto rounded-md p-1 text-ink-400 opacity-0 transition-opacity hover:bg-ink-200 hover:text-ink-900 focus:opacity-100 group-hover:opacity-100"
                      aria-label="Group options"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  )}
                >
                  {(close) => (
                    <>
                      <MenuItem
                        onClick={() => {
                          close();
                          const name = window.prompt('Rename group', group.name);
                          if (name) onRenameGroup(group.id, name);
                        }}
                        icon={<Pencil className="h-4 w-4" />}
                      >
                        Rename group
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          close();
                          onAddItem(group.id);
                        }}
                        icon={<Plus className="h-4 w-4" />}
                      >
                        Add item
                      </MenuItem>
                      <MenuSeparator />
                      <MenuItem
                        danger
                        onClick={() => {
                          close();
                          onDeleteGroup(group.id);
                        }}
                        icon={<Trash2 className="h-4 w-4" />}
                      >
                        Delete group
                      </MenuItem>
                    </>
                  )}
                </Menu>
              )}
            </div>

            {!isCollapsed && (
              <>
                {groupItems.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    columns={columns}
                    members={members}
                    editing={editing}
                    setEditing={setEditing}
                    onOpenItem={onOpenItem}
                    onCellChange={onCellChange}
                    onDragStart={() => setDragId(item.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setDropTarget(null);
                    }}
                    isDragging={dragId === item.id}
                    readOnly={readOnly}
                  />
                ))}

                {/* add item row */}
                {addingTo === group.id ? (
                  <div
                    className="flex items-center border-b border-ink-100 bg-white"
                    style={{ minWidth: 320 + columns.reduce((a, c) => a + c.width, 0) }}
                  >
                    <div className="sticky left-0 flex w-[320px] shrink-0 items-center gap-2 bg-white px-3 py-1.5">
                      <span className="h-4 w-4 rounded-md bg-brand-100" />
                      <input
                        ref={addInputRef}
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            submitNewItem(group.id);
                            setTimeout(() => addInputRef.current?.focus(), 20);
                          }
                          if (e.key === 'Escape') {
                            setAddingTo(null);
                            setNewItemName('');
                          }
                        }}
                        placeholder="Item name..."
                        className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink-300"
                        autoFocus
                      />
                      <button
                        onClick={() => {
                          submitNewItem(group.id);
                          setAddingTo(null);
                        }}
                        className="rounded-md bg-brand-500 px-2 py-1 text-[11.5px] font-bold text-white"
                      >
                        Add
                      </button>
                    </div>
                    {columns.map((c) => (
                      <div key={c.id} className="shrink-0 border-r border-ink-100" style={{ width: c.width }} />
                    ))}
                  </div>
                ) : (
                  !readOnly && (
                    <button
                      onClick={() => {
                        setAddingTo(group.id);
                        setTimeout(() => addInputRef.current?.focus(), 20);
                      }}
                      className="flex w-full items-center gap-2 border-b border-ink-100 px-3 py-1.5 text-left text-[13px] font-medium text-ink-400 transition-colors hover:bg-ink-50 hover:text-ink-600"
                    >
                      <Plus className="h-4 w-4" />
                      Add item
                    </button>
                  )
                )}
              </>
            )}
          </div>
        );
      })}

      {/* add group */}
      {!readOnly && (
        <div className="sticky left-0 flex items-center gap-2 bg-white px-3 py-2.5" style={{ minWidth: 600 }}>
          <button
            onClick={onAddGroup}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-bold text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
          >
            <Plus className="h-4 w-4" />
            Add group
          </button>
        </div>
      )}
    </div>
  );
}

function ItemRow({
  item,
  columns,
  members,
  editing,
  setEditing,
  onOpenItem,
  onCellChange,
  onDragStart,
  onDragEnd,
  isDragging,
  readOnly = false,
}: {
  item: Item;
  columns: Column[];
  members: User[];
  editing: { itemId: string; columnId: string; anchor: HTMLElement } | null;
  setEditing: (e: any) => void;
  onOpenItem: (item: Item) => void;
  onCellChange: (itemId: string, columnId: string, value: any) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  isDragging: boolean;
  readOnly?: boolean;
}) {
  return (
    <div
      draggable={!readOnly}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', item.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'group flex items-stretch border-b border-ink-100 bg-white transition-colors hover:bg-ink-50/60',
        isDragging && 'opacity-40'
      )}
    >
      <div className="sticky left-0 z-10 flex w-[320px] shrink-0 items-center gap-2 bg-inherit px-3 py-1.5">
        {!readOnly && (
          <button
            onClick={() => onOpenItem(item)}
            className="cursor-grab text-ink-300 opacity-0 transition-opacity hover:text-ink-600 group-hover:opacity-100 active:cursor-grabbing"
            aria-label="Open item"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
        <span className="h-2 w-2 shrink-0 rounded-full bg-ink-300 group-hover:bg-brand-400" />
        <button
          onClick={() => onOpenItem(item)}
          className="min-w-0 flex-1 truncate text-left text-[13px] font-medium text-ink-900 hover:text-brand-600"
        >
          {item.name}
        </button>
      </div>

      {columns.map((col) => {
        const value = item.cells?.[col.id];
        const isEditing = editing?.itemId === item.id && editing?.columnId === col.id;
        return (
          <div
            key={col.id}
            className="flex shrink-0 items-center border-r border-ink-100 px-3 py-1.5"
            style={{ width: col.width }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (readOnly) return;
                setEditing({ itemId: item.id, columnId: col.id, anchor: e.currentTarget });
              }}
              className={cn(
                'flex w-full min-w-0 items-center rounded-md px-1 py-0.5 text-left transition-colors hover:bg-ink-100',
                isEditing && 'bg-ink-100 ring-2 ring-brand-400'
              )}
            >
              <CellDisplay column={col} value={value} members={members} />
            </button>
            {isEditing && (
              <CellEditor
                column={col}
                value={value}
                members={members}
                anchor={editing!.anchor}
                onClose={() => setEditing(null)}
                onChange={(v) => onCellChange(item.id, col.id, v)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
