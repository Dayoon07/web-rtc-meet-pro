export type TeamRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export type TeamPermission =
  | 'INVITE_MEMBER'
  | 'CREATE_GROUP_ROOM'
  | 'CANCEL_ANY_MEETING'
  | 'MANAGE_ROLES'
  | 'REMOVE_MEMBER'
  | 'DELETE_TEAM'
  | 'DELETE_ANY_MESSAGE'
  | 'MANAGE_TEAM'
  | 'VIEW_AUDIT_LOG'

export type TeamSummary = {
  id: number
  name: string
  description: string | null
  ownerId: number
  myRole: TeamRole
  myPermissions: TeamPermission[]
  memberCount: number
  createdAt: string
  /** 고정 주소 /t/{slug} */
  slug?: string | null
}

export type TeamMember = {
  userId: number
  nickname: string
  email: string
  profileImageUrl: string | null
  role: TeamRole
  joinedAt: string
  removable: boolean
}

export type TeamDetail = {
  team: TeamSummary
  members: TeamMember[]
  limits: {
    maxMembers: number
    maxGroupRooms: number | null
    pendingInvitations: number
    usedMembers: number
    ownedTeamCount: number
    maxMeetingParticipants: number
    recordingEnabled: boolean
    planCode: string
  }
  settings?: TeamSettings
}

/** adminTools 가 false 면(Business 가 아니면) 이메일 도메인 제한은 저장돼 있어도 쓰이지 않는다 */
export type TeamSettings = { slug: string | null; allowedEmailDomains: string[]; adminTools: boolean }

export type TeamAuditAction =
  | 'TEAM_RENAMED'
  | 'TEAM_SLUG_CHANGED'
  | 'EMAIL_DOMAINS_CHANGED'
  | 'MEMBER_INVITED'
  | 'INVITATION_CANCELED'
  | 'MEMBER_JOINED'
  | 'MEMBER_LEFT'
  | 'MEMBER_REMOVED'
  | 'ROLE_CHANGED'
  | 'INVITE_LINK_CREATED'
  | 'INVITE_LINK_DELETED'
  | 'CHANNEL_CREATED'
  | 'CHANNEL_RENAMED'
  | 'CHANNEL_MOVED'
  | 'CATEGORY_CREATED'
  | 'CATEGORY_RENAMED'
  | 'CATEGORY_DELETED'

export type TeamAuditLog = {
  id: number
  action: TeamAuditAction
  actorName: string | null
  target: string | null
  detail: string | null
  createdAt: string
}

/** nextBefore 를 다음 요청에 넘기면 더 오래된 쪽. null = 끝 */
export type TeamAuditPage = { items: TeamAuditLog[]; nextBefore: number | null }

export type Invitation = {
  id: number
  teamId: number
  teamName: string
  inviterName: string
  inviteeEmail: string
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'CANCELED'
  expiresAt: string
  createdAt: string
}

export type InviteLink = {
  id: number
  token: string
  hasPassword: boolean
  joinCount: number
  createdByName: string | null
  createdAt: string
}

export type InviteLinkPreview = {
  teamId: number
  teamName: string
  teamDescription: string | null
  memberCount: number
  hasPassword: boolean
  alreadyMember: boolean
}

export type InviteLinkJoined = { teamId: number; teamName: string }

export type CreateTeamRequest = { name: string; description?: string }
export type UpdateTeamRequest = { name: string; description: string | null; slug: string | null }
export type EmailDomainsRequest = { domains: string[] }
export type InviteLinkPasswordRequest = { password?: string }
export type InviteRequest = { email: string }
export type ChangeRoleRequest = { role: Exclude<TeamRole, 'OWNER'> }
