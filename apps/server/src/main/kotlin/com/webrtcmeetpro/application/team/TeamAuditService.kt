package com.webrtcmeetpro.application.team

import com.webrtcmeetpro.application.plan.PlanService
import com.webrtcmeetpro.common.error.BusinessException
import com.webrtcmeetpro.common.error.ErrorCode
import com.webrtcmeetpro.domain.team.TeamAuditAction
import com.webrtcmeetpro.domain.team.TeamAuditLog
import com.webrtcmeetpro.domain.team.TeamAuditLogRepository
import com.webrtcmeetpro.domain.team.TeamPermission
import com.webrtcmeetpro.domain.team.dto.res.TeamAuditLogResDto
import com.webrtcmeetpro.domain.team.dto.res.TeamAuditPageResDto
import com.webrtcmeetpro.domain.user.UserRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

/**
 * 팀 관리 이력. 기록은 플랜과 관계없이 남기고(나중에 Business 로 올려도 이어서 보이게), 보기는 Business 만.
 * 1년이 지나면 PrivacyRetentionService 가 지운다.
 */
@Service
@Transactional(readOnly = true)
class TeamAuditService(
    private val logs: TeamAuditLogRepository,
    private val users: UserRepository,
    private val access: TeamAccess,
    private val planService: PlanService,
) {
    /** 부르는 쪽의 트랜잭션에 같이 묶인다 (일이 취소되면 기록도 남지 않게) */
    @Transactional
    fun record(teamId: Long, actorId: Long?, action: TeamAuditAction, target: String? = null, detail: String? = null) {
        logs.save(TeamAuditLog(teamId, actorId, action, target?.take(TeamAuditLog.TARGET_MAX), detail?.take(TeamAuditLog.DETAIL_MAX)))
    }

    fun list(teamId: Long, userId: Long, before: Long?): TeamAuditPageResDto {
        access.requirePermission(teamId, userId, TeamPermission.VIEW_AUDIT_LOG)
        if (!planService.planOfTeam(teamId).adminTools) throw BusinessException(ErrorCode.PLAN_ADMIN_TOOLS_REQUIRED)
        val rows = if (before == null) logs.findTop51ByTeamIdOrderByIdDesc(teamId) else logs.findTop51ByTeamIdAndIdLessThanOrderByIdDesc(teamId, before)
        val page = rows.take(TeamAuditLog.PAGE_SIZE)
        val names = users.findAllByIdIn(page.mapNotNull { it.actorId }.distinct()).associate { it.id!! to it.nickname }
        return TeamAuditPageResDto(
            items = page.map { TeamAuditLogResDto(it.id!!, it.action, it.actorId?.let(names::get), it.target, it.detail, it.createdDt) },
            nextBefore = if (rows.size > TeamAuditLog.PAGE_SIZE) page.last().id else null,
        )
    }
}
