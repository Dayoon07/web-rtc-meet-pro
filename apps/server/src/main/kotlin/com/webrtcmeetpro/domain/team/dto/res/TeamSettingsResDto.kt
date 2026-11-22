package com.webrtcmeetpro.domain.team.dto.res

/**
 * 팀 설정 (소유자가 고친다).
 * adminTools 가 false 면(Business 가 아니면) 이메일 도메인 제한은 저장돼 있어도 쓰이지 않는다.
 */
data class TeamSettingsResDto(
    val slug: String?,
    val allowedEmailDomains: List<String>,
    val adminTools: Boolean,
)
