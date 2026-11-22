import { useQueryClient } from '@tanstack/react-query'
import { createContext, type DragEvent, useContext, useState } from 'react'
import { chatApi, chatKeys, type ChatCategory, type ChatRoom } from '@/entities/chat'
import { toastError } from '@/shared/api'
import type { RoomSectionData } from '../lib/sections'

type Dragging = { kind: 'room'; roomId: number } | { kind: 'category'; categoryId: number }

/** 끌고 있는 것을 놓을 자리. index 앞에 들어간다 */
type DropTarget = { kind: 'room'; sectionKey: string; index: number } | { kind: 'category'; index: number }

/** 행의 위쪽 반이면 그 행 앞, 아래쪽 반이면 뒤 */
const halfIndex = (e: DragEvent<HTMLElement>, index: number) => {
  const box = e.currentTarget.getBoundingClientRect()
  return e.clientY < box.top + box.height / 2 ? index : index + 1
}

/** 채널 칸(카테고리 + 카테고리 없음)만 받는다. 1:1 대화 칸은 순서를 바꾸지 않는다 */
const acceptsChannels = (section: RoomSectionData) => section.key !== 'direct'

/**
 * 사이드바에서 채널과 카테고리를 끌어 순서를 바꾼다 (관리자만).
 * 놓으면 화면을 먼저 바꾸고 서버에 저장한다. 실패하면 서버 값으로 되돌린다.
 */
export function useSidebarDrag(teamId: number, enabled: boolean) {
  const queryClient = useQueryClient()
  const [dragging, setDragging] = useState<Dragging | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)

  const reset = () => {
    setDragging(null)
    setTarget(null)
  }

  const refetch = () => {
    void queryClient.invalidateQueries({ queryKey: chatKeys.rooms(teamId) })
    void queryClient.invalidateQueries({ queryKey: chatKeys.categories(teamId) })
  }

  const dropRoom = (section: RoomSectionData, index: number, roomId: number) => {
    const ids = section.rooms.map((r) => r.id)
    const from = ids.indexOf(roomId)
    const next = ids.filter((id) => id !== roomId)
    next.splice(from >= 0 && from < index ? index - 1 : index, 0, roomId)
    if (from >= 0 && next.every((id, i) => id === ids[i])) return
    const categoryId = section.category?.id ?? null
    const order = new Map(next.map((id, i) => [id, i]))
    queryClient.setQueryData<ChatRoom[]>(chatKeys.rooms(teamId), (rooms) =>
      rooms?.map((r) => (order.has(r.id) ? { ...r, categoryId, sortOrder: order.get(r.id) } : r)),
    )
    chatApi.reorderChannels(teamId, categoryId, next).then(refetch, (e: unknown) => {
      refetch()
      toastError(e)
    })
  }

  const dropCategory = (categories: ChatCategory[], index: number, categoryId: number) => {
    const ids = categories.map((c) => c.id)
    const from = ids.indexOf(categoryId)
    const next = ids.filter((id) => id !== categoryId)
    next.splice(from < index ? index - 1 : index, 0, categoryId)
    if (next.every((id, i) => id === ids[i])) return
    queryClient.setQueryData<ChatCategory[]>(chatKeys.categories(teamId), (cur) =>
      cur?.map((c) => ({ ...c, sortOrder: next.indexOf(c.id) })).sort((a, b) => a.sortOrder - b.sortOrder),
    )
    chatApi.reorderCategories(teamId, next).then(refetch, (e: unknown) => {
      refetch()
      toastError(e)
    })
  }

  /** 채널 한 줄: 끌기 시작 + 그 줄 위·아래에 놓기 */
  const roomHandlers = (room: ChatRoom, section: RoomSectionData, index: number) => {
    if (!enabled || room.type !== 'GROUP' || !acceptsChannels(section)) return {}
    return {
      draggable: true,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', String(room.id))
        setDragging({ kind: 'room', roomId: room.id })
      },
      onDragEnd: reset,
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (dragging?.kind !== 'room') return
        e.preventDefault()
        e.stopPropagation()
        const at = halfIndex(e, index)
        if (target?.kind !== 'room' || target.sectionKey !== section.key || target.index !== at) setTarget({ kind: 'room', sectionKey: section.key, index: at })
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (dragging?.kind !== 'room') return
        e.preventDefault()
        e.stopPropagation()
        dropRoom(section, halfIndex(e, index), dragging.roomId)
        reset()
      },
    }
  }

  /** 칸 전체(빈 칸이나 맨 아래): 끝에 놓는다 */
  const sectionHandlers = (section: RoomSectionData) => {
    if (!enabled || !acceptsChannels(section)) return {}
    return {
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (dragging?.kind !== 'room') return
        e.preventDefault()
        const at = section.rooms.length
        if (target?.kind !== 'room' || target.sectionKey !== section.key || target.index !== at) setTarget({ kind: 'room', sectionKey: section.key, index: at })
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (dragging?.kind !== 'room') return
        e.preventDefault()
        dropRoom(section, section.rooms.length, dragging.roomId)
        reset()
      },
    }
  }

  /** 카테고리 머리줄: 끌어서 카테고리 순서를 바꾼다 */
  const categoryHandlers = (categories: ChatCategory[], category: ChatCategory | undefined, index: number) => {
    if (!enabled || !category) return {}
    return {
      draggable: true,
      onDragStart: (e: DragEvent<HTMLElement>) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', `category:${category.id}`)
        setDragging({ kind: 'category', categoryId: category.id })
      },
      onDragEnd: reset,
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (dragging?.kind !== 'category') return
        e.preventDefault()
        const at = halfIndex(e, index)
        if (target?.kind !== 'category' || target.index !== at) setTarget({ kind: 'category', index: at })
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (dragging?.kind !== 'category') return
        e.preventDefault()
        dropCategory(categories, halfIndex(e, index), dragging.categoryId)
        reset()
      },
    }
  }

  return {
    enabled,
    draggingRoomId: dragging?.kind === 'room' ? dragging.roomId : null,
    draggingCategoryId: dragging?.kind === 'category' ? dragging.categoryId : null,
    /** 이 칸의 index 자리에 놓일 표시를 그릴지 */
    roomLineAt: (sectionKey: string, index: number) => target?.kind === 'room' && target.sectionKey === sectionKey && target.index === index,
    categoryLineAt: (index: number) => target?.kind === 'category' && target.index === index,
    roomHandlers,
    sectionHandlers,
    categoryHandlers,
  }
}

export type SidebarDrag = ReturnType<typeof useSidebarDrag>

export const SidebarDragContext = createContext<SidebarDrag | null>(null)

export function useSidebarDragContext(): SidebarDrag | null {
  return useContext(SidebarDragContext)
}
