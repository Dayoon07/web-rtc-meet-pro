package com.webrtcmeetpro.domain.team

import com.webrtcmeetpro.domain.common.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table

/** 화면 문구는 웹이 이 이름으로 고른다 (audit.actions.*) */
enum class TeamAuditAction {
    TEAM_RENAMED,
    TEAM_SLUG_CHANGED,
    EMAIL_DOMAINS_CHANGED,
    MEMBER_INVITED,
    INVITATION_CANCELED,
    MEMBER_JOINED,
    MEMBER_LEFT,
    MEMBER_REMOVED,
    ROLE_CHANGED,
    INVITE_LINK_CREATED,
    INVITE_LINK_DELETED,
    CHANNEL_CREATED,
    CHANNEL_RENAMED,
    CHANNEL_MOVED,
    CATEGORY_CREATED,
    CATEGORY_RENAMED,
    CATEGORY_DELETED,
}

/**
 * 누가 언제 팀원·초대·역할·채널·설정을 바꿨는지. Business 플랜이면 소유자·관리자가 본다.
 * target 은 사람·채널 이름을 그때 글자 그대로 남긴다 (나중에 이름이 바뀌어도 그때 무엇이었는지 보이게).
 */
@Entity
@Table(name = "team_audit_logs")
class TeamAuditLog(
    @Column(nullable = false)
    val teamId: Long,

    val actorId: Long?,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    val action: TeamAuditAction,

    val target: String?,

    val detail: String?,
) : BaseEntity() {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "audit_log_id")
    var id: Long? = null
        protected set

    companion object {
        const val TARGET_MAX = 200
        const val DETAIL_MAX = 500
        const val PAGE_SIZE = 50
    }
}

interface TeamAuditLogRepository {
    fun save(log: TeamAuditLog): TeamAuditLog
    /** 최신순. 한 쪽은 [PAGE_SIZE] 개이고, 하나 더 읽어 다음 쪽이 있는지 본다 */
    fun findTop51ByTeamIdOrderByIdDesc(teamId: Long): List<TeamAuditLog>
    fun findTop51ByTeamIdAndIdLessThanOrderByIdDesc(teamId: Long, beforeId: Long): List<TeamAuditLog>
}
