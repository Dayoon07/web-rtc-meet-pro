import { Copy, Link2, Save, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { TeamDetail } from '@/entities/team'
import { errorMessage } from '@/shared/api'
import { ROUTES } from '@/shared/config/routes'
import { Badge, Button, Card, Field, FieldError, IconButton, Input, LinkButton } from '@/shared/ui'
import { teamSlugUrl, useTeamSettings } from '../model/use-team-settings'

type Settings = ReturnType<typeof useTeamSettings>

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(done)
  } catch {
    toast(text)
  }
}

function InfoForm({ info }: { info: Settings['info'] }) {
  const { t } = useTranslation()
  const prefix = `${window.location.host}${ROUTES.teamSlug('')}`
  return (
    <form onSubmit={info.submit} className="flex flex-col gap-4">
      <Field label={t('teams.settings.name')} htmlFor="team-name" required>
        <Input id="team-name" maxLength={100} value={info.name} onChange={(e) => info.setName(e.target.value)} />
      </Field>
      <Field label={t('teams.settings.description')} htmlFor="team-description">
        <Input id="team-description" maxLength={500} value={info.description} onChange={(e) => info.setDescription(e.target.value)} />
      </Field>
      <Field label={t('teams.settings.slug')} htmlFor="team-slug" hint={t('teams.settings.slugHint')}>
        <div className="flex items-center gap-2">
          <span className="flex h-11 min-w-0 flex-1 items-center rounded-lg border border-gray-300 bg-gray-50 pl-3 focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-800">
            <span className="shrink-0 text-sm text-gray-500 dark:text-gray-400">{prefix}</span>
            <input
              id="team-slug"
              value={info.slug}
              onChange={(e) => info.setSlug(e.target.value)}
              placeholder="my-team"
              maxLength={30}
              autoComplete="off"
              spellCheck={false}
              className="h-full min-w-0 flex-1 rounded-r-lg bg-white px-1 text-[15px] text-gray-900 outline-none dark:bg-gray-900 dark:text-gray-100"
            />
          </span>
          {info.savedSlug && (
            <IconButton label={t('teams.settings.copySlug')} onClick={() => void copy(teamSlugUrl(info.savedSlug ?? ''), t('teams.settings.slugCopied'))}>
              <Copy className="size-4" />
            </IconButton>
          )}
        </div>
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" icon={<Save className="size-4" />} loading={info.saving} disabled={!info.canSave}>
          {t('common.save')}
        </Button>
        <FieldError>{errorMessage(info.error)}</FieldError>
      </div>
    </form>
  )
}

function DomainsForm({ domains }: { domains: Settings['domains'] }) {
  const { t } = useTranslation()
  if (!domains.adminTools) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-gray-500 dark:text-gray-400">{t('teams.settings.domainsBusinessOnly')}</p>
        <LinkButton to={ROUTES.billing} variant="outline" size="sm">
          {t('teams.settings.seePlans')}
        </LinkButton>
      </div>
    )
  }
  return (
    <form onSubmit={domains.submit} className="flex flex-col gap-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">{t('teams.settings.domainsHint')}</p>
      <Field label={t('teams.settings.domains')} htmlFor="team-domains" hint={t('teams.settings.domainsExample')}>
        <Input
          id="team-domains"
          value={domains.value}
          onChange={(e) => domains.setValue(e.target.value)}
          placeholder="company.com, company.co.kr"
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" icon={<ShieldCheck className="size-4" />} loading={domains.saving} disabled={!domains.count && !domains.restricted}>
          {domains.count || !domains.restricted ? t('teams.settings.domainsSave') : t('teams.settings.domainsClear')}
        </Button>
        <FieldError>{errorMessage(domains.error)}</FieldError>
      </div>
    </form>
  )
}

/** 팀 소유자: 이름·설명·고정 주소, Business 면 가입 이메일 도메인 제한 */
export function TeamSettingsPanel({ detail }: { detail: TeamDetail }) {
  const { t } = useTranslation()
  const settings = useTeamSettings(detail)
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
          <Link2 className="size-4 text-brand-600" />
          {t('teams.settings.infoTitle')}
        </h3>
        <InfoForm info={settings.info} />
      </Card>
      <Card>
        <h3 className="mb-4 flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
          <ShieldCheck className="size-4 text-brand-600" />
          {t('teams.settings.domainsTitle')}
          <Badge tone="brand">Business</Badge>
        </h3>
        <DomainsForm domains={settings.domains} />
      </Card>
    </div>
  )
}
