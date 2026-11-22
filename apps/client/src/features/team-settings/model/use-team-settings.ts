import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { teamApi, teamKeys, type TeamDetail } from '@/entities/team'
import { ROUTES } from '@/shared/config/routes'

export const teamSlugUrl = (slug: string) => `${window.location.origin}${ROUTES.teamSlug(slug)}`

/** 소문자·숫자·하이픈만 남긴다 (서버도 같은 규칙으로 다시 확인한다) */
const cleanSlug = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30)

/** "company.com, @dev.co.kr" 처럼 쉼표·줄바꿈·공백으로 나눠 쓴 것을 목록으로 */
const splitDomains = (value: string) =>
  value
    .split(/[\s,;]+/)
    .map((d) => d.trim().replace(/^@/, '').toLowerCase())
    .filter(Boolean)

export function useTeamSettings(detail: TeamDetail) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const teamId = detail.team.id
  const [name, setName] = useState(detail.team.name)
  const [description, setDescription] = useState(detail.team.description ?? '')
  const [slug, setSlug] = useState(detail.settings?.slug ?? '')
  const [domains, setDomains] = useState((detail.settings?.allowedEmailDomains ?? []).join(', '))

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) })
    void queryClient.invalidateQueries({ queryKey: teamKeys.all })
    void queryClient.invalidateQueries({ queryKey: teamKeys.auditLogs(teamId) })
  }

  const saveInfo = useMutation({
    mutationFn: () => teamApi.update(teamId, { name: name.trim(), description: description.trim() || null, slug: slug || null }),
    onSuccess: () => {
      toast.success(t('teams.settings.saved'))
      refresh()
    },
  })

  const saveDomains = useMutation({
    mutationFn: () => teamApi.setEmailDomains(teamId, splitDomains(domains)),
    onSuccess: (settings) => {
      setDomains(settings.allowedEmailDomains.join(', '))
      toast.success(settings.allowedEmailDomains.length ? t('teams.settings.domainsSaved') : t('teams.settings.domainsCleared'))
      refresh()
    },
  })

  return {
    info: {
      name,
      description,
      slug,
      setName,
      setDescription,
      setSlug: (value: string) => setSlug(cleanSlug(value)),
      savedSlug: detail.settings?.slug ?? null,
      canSave: name.trim().length > 0 && !saveInfo.isPending,
      saving: saveInfo.isPending,
      error: saveInfo.error,
      submit: (e: FormEvent) => {
        e.preventDefault()
        if (name.trim()) saveInfo.mutate()
      },
    },
    domains: {
      value: domains,
      setValue: setDomains,
      adminTools: detail.settings?.adminTools ?? false,
      count: splitDomains(domains).length,
      /** 저장된 제한이 있어야 비우고 "제한 풀기" 를 할 수 있다 */
      restricted: (detail.settings?.allowedEmailDomains.length ?? 0) > 0,
      saving: saveDomains.isPending,
      error: saveDomains.error,
      submit: (e: FormEvent) => {
        e.preventDefault()
        saveDomains.mutate()
      },
    },
  }
}
