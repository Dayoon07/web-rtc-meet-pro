import { Link2Off } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { useTeamBySlugQuery } from '@/entities/team'
import { ApiError } from '@/shared/api'
import { ROUTES } from '@/shared/config/routes'
import { EmptyState, LinkButton, Spinner } from '@/shared/ui'

/** /t/{slug}: 팀원이면 그 팀의 채팅을 연다 */
export function TeamSlugPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const slug = useParams().slug ?? ''
  const { data: team, error } = useTeamBySlugQuery(slug)

  useEffect(() => {
    if (team) navigate(ROUTES.chat(team.id), { replace: true })
  }, [team, navigate])

  if (!error) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="size-6 text-brand-600" />
      </div>
    )
  }
  const notMember = error instanceof ApiError && error.code === 'NOT_TEAM_MEMBER'
  return (
    <EmptyState
      icon={<Link2Off />}
      title={t(notMember ? 'teams.slug.notMember' : 'teams.slug.notFound')}
      description={t(notMember ? 'teams.slug.notMemberHint' : 'teams.slug.notFoundHint')}
      action={<LinkButton to={ROUTES.chat()}>{t('join.goHome')}</LinkButton>}
    />
  )
}
