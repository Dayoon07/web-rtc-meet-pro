package com.webrtcmeetpro.domain.team.dto.res

import com.webrtcmeetpro.domain.team.TeamAuditAction
import java.time.LocalDateTime

data class TeamAuditLogResDto(
    val id: Long,
    val action: TeamAuditAction,
    /** 한 사람이 탈퇴했거나 시스템이면 null */
    val actorName: String?,
    val target: String?,
    val detail: String?,
    val createdAt: LocalDateTime,
)

/** nextBefore 를 다음 요청의 before 로 넘기면 더 오래된 쪽이 온다. null = 끝 */
data class TeamAuditPageResDto(val items: List<TeamAuditLogResDto>, val nextBefore: Long?)
