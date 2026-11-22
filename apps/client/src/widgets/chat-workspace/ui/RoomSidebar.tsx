import { ChevronDown, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatRoom } from '@/entities/chat'
import { cn } from '@/shared/lib/cn'
import { buildSections, type RoomSectionData } from '../lib/sections'
import { useWorkspace } from '../model/context'
import { SidebarDragContext, useSidebarDrag, useSidebarDragContext } from '../model/use-sidebar-drag'
import { RoomRow } from './RoomRow'

const sectionIcon = 'rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200'

/** 끌어 놓을 자리 표시 (보라 줄) */
function DropLine({ show }: { show: boolean }) {
  if (!show) return null
  return <span aria-hidden className="pointer-events-none absolute inset-x-2 -top-px z-10 h-0.5 rounded-full bg-brand-500" />
}

type Collapse = { isCollapsed: (key: string) => boolean; toggle: (key: string) => void }

function useCollapse(): Collapse {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  return {
    isCollapsed: (key) => collapsed.has(key),
    toggle: (key) =>
      setCollapsed((cur) => {
        const next = new Set(cur)
        if (next.has(key)) next.delete(key)
        else next.add(key)
        return next
      }),
  }
}

function SectionActions({ section }: { section: RoomSectionData }) {
  const { t } = useTranslation()
  const ws = useWorkspace()
  if (section.addTo === undefined) return null
  const category = section.category
  return (
    <span className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
      <button type="button" className={sectionIcon} aria-label={t('chat.addChannel')} title={t('chat.addChannel')} onClick={() => ws.dialogs.channel.show(section.addTo ?? null)}>
        <Plus className="size-3.5" />
      </button>
      {category && (
        <>
          <button type="button" className={sectionIcon} aria-label={t('chat.renameCategory')} title={t('chat.renameCategory')} onClick={() => ws.dialogs.category.show(category)}>
            <Pencil className="size-3.5" />
          </button>
          <button type="button" className={sectionIcon} aria-label={t('chat.deleteCategory')} title={t('chat.deleteCategory')} onClick={() => ws.deleteCategory(category)}>
            <Trash2 className="size-3.5" />
          </button>
        </>
      )}
    </span>
  )
}

/** 채널 한 줄. 관리자는 끌어서 같은 칸이나 다른 카테고리로 옮길 수 있다 */
function RoomSlot({ room, slot }: { room: ChatRoom; slot: { section: RoomSectionData; index: number } }) {
  const drag = useSidebarDragContext()
  const handlers = drag?.roomHandlers(room, slot.section, slot.index) ?? {}
  return (
    <li {...handlers} className={cn('relative', drag?.draggingRoomId === room.id && 'opacity-40')}>
      <DropLine show={drag?.roomLineAt(slot.section.key, slot.index) === true} />
      <RoomRow room={room} />
    </li>
  )
}

function RoomSection({ section, collapse }: { section: RoomSectionData; collapse: Collapse }) {
  const { t } = useTranslation()
  const ws = useWorkspace()
  const drag = useSidebarDragContext()
  const collapsed = collapse.isCollapsed(section.key)
  const unread = section.rooms.reduce((n, r) => n + r.unreadCount, 0)
  const categoryIndex = section.category ? ws.categories.findIndex((c) => c.id === section.category?.id) : -1
  const header = drag?.categoryHandlers(ws.categories, section.category, categoryIndex) ?? {}
  const draggableHeader = 'draggable' in header
  return (
    <div {...(drag?.sectionHandlers(section) ?? {})}>
      <div {...header} className={cn('group relative flex items-center gap-1 px-2 pt-3 pb-1', drag?.draggingCategoryId === section.category?.id && 'opacity-40')}>
        <DropLine show={categoryIndex >= 0 && drag?.categoryLineAt(categoryIndex) === true} />
        {draggableHeader && (
          <GripVertical aria-hidden className="-mr-1 size-3.5 shrink-0 cursor-grab text-gray-300 opacity-0 group-hover:opacity-100 dark:text-gray-600" />
        )}
        <button
          type="button"
          onClick={() => collapse.toggle(section.key)}
          aria-expanded={!collapsed}
          title={draggableHeader ? t('chat.dragToReorder') : undefined}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-sm font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <ChevronDown className={cn('size-4 shrink-0 transition-transform', collapsed && '-rotate-90')} />
          <span className="truncate">{section.title}</span>
          {collapsed && unread > 0 && <span className="ml-1 size-2 shrink-0 rounded-full bg-brand-600" />}
        </button>
        <SectionActions section={section} />
      </div>
      {!collapsed &&
        (section.rooms.length ? (
          <ul className="relative flex flex-col gap-0.5 px-2">
            {section.rooms.map((room, index) => (
              <RoomSlot key={room.id} room={room} slot={{ section, index }} />
            ))}
            <li aria-hidden className="relative h-1">
              <DropLine show={drag?.roomLineAt(section.key, section.rooms.length) === true} />
            </li>
          </ul>
        ) : (
          section.emptyHint && (
            <p className="relative px-5 py-1.5 text-xs text-gray-400">
              <DropLine show={drag?.roomLineAt(section.key, 0) === true} />
              {section.emptyHint}
            </p>
          )
        ))}
    </div>
  )
}

export function RoomSidebar() {
  const { t } = useTranslation()
  const ws = useWorkspace()
  const collapse = useCollapse()
  const drag = useSidebarDrag(ws.activeTeamId, ws.canManage)
  if (!ws.rooms.length && !ws.categories.length) return <p className="px-4 py-10 text-center text-sm text-gray-400">{t('chat.noRooms')}</p>
  return (
    <SidebarDragContext.Provider value={drag}>
      <div className="pb-3">
        {buildSections(ws.rooms, ws.categories, ws.canManage, t).map((section) => (
          <RoomSection key={section.key} section={section} collapse={collapse} />
        ))}
      </div>
    </SidebarDragContext.Provider>
  )
}
