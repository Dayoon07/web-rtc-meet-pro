import { History } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { type TeamAuditLog, type TeamDetail, type TeamRole, useTeamAuditLogsQuery } from '@/entities/team'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config/routes'
import { useFormat } from '@/shared/lib/format'
import { Button, Card, EmptyState, FieldError, LinkButton, Spinner } from '@/shared/ui'

/** 문구에 넣을 값. 역할은 이름으로, 비어 있는 값은 "없음" 으로 */
function useLogText() {
  const { t } = useTranslation()
  const detailOf = (log: TeamAuditLog) => {
    switch (log.action) {
      case 'ROLE_CHANGED':
        return log.detail ? t(`teams.roles.${log.detail as TeamRole}`) : ''
      case 'MEMBER_JOINED':
        return log.detail ? t(`teams.audit.via.${log.detail as 'invitation' | 'link'}`) : ''
      case 'INVITE_LINK_CREATED':
        return log.detail ? t('teams.audit.withPassword') : ''
      default:
        return log.detail ?? t('teams.audit.none')
    }
  }
  return (log: TeamAuditLog) => {
    const detail = detailOf(log)
    return t(`teams.audit.actions.${log.action}`, {
      actor: log.actorName ?? t('teams.audit.unknown'),
      target: log.target ?? t('teams.audit.none'),
      detail,
    })
  }
}

/** Business 플랜의 소유자·관리자: 누가 언제 팀원·초대·역할·채널·설정을 바꿨는지 */
export function AuditLogPanel({ detail }: { detail: TeamDetail }) {
  const { t } = useTranslation()
  const fmt = useFormat()
  const text = useLogText()
  const adminTools = detail.settings?.adminTools ?? false
  const query = useTeamAuditLogsQuery(detail.team.id, adminTools)

  if (!adminTools) {
    return (
      <EmptyState
        icon={<History />}
        title={t('teams.audit.businessOnly')}
        description={t('teams.audit.businessOnlyHint')}
        action={<LinkButton to={ROUTES.billing}>{t('teams.settings.seePlans')}</LinkButton>}
      />
    )
  }
  if (query.isPending) return <Spinner className="mx-auto size-6 text-brand-600" />
  if (query.isError) return <FieldError>{errorMessage(query.error)}</FieldError>

  const logs = query.data.pages.flatMap((p) => p.items)
  if (!logs.length) return <EmptyState icon={<History />} title={t('teams.audit.empty')} description={t('teams.audit.emptyHint')} />

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-gray-500 dark:text-gray-400">{t('teams.audit.hint')}</p>
      <Card className="p-0">
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {logs.map((log) => (
            <li key={log.id} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-center sm:gap-4">
              <span className="shrink-0 text-xs text-gray-400 tabular-nums sm:w-48">
                {fmt.date(log.createdAt)} {fmt.time(log.createdAt)}
              </span>
              <span className="min-w-0 flex-1 text-sm break-words text-gray-800 dark:text-gray-200">{text(log)}</span>
            </li>
          ))}
        </ul>
      </Card>
      {query.hasNextPage && (
        <Button variant="outline" className="self-center" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {t('teams.audit.more')}
        </Button>
      )}
    </div>
  )
}
