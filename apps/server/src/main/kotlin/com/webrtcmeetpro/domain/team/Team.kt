package com.webrtcmeetpro.domain.team

import com.webrtcmeetpro.domain.common.BaseEntity
import jakarta.persistence.Column
import jakarta.persistence.Convert
import org.hibernate.type.YesNoConverter
import java.time.LocalDateTime
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table

enum class TeamStatus { ACTIVE, DELETED }

@Entity
@Table(name = "teams")
class Team(
    @Column(nullable = false)
    val ownerId: Long,

    @Column(nullable = false)
    var name: String,

    var description: String? = null,
) : BaseEntity() {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "team_id")
    var id: Long? = null
        protected set

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: TeamStatus = TeamStatus.ACTIVE
        protected set

    /** 1명당 월 초과 요금에 동의했다는 뜻이다 */
    @Convert(converter = YesNoConverter::class)
    @Column(nullable = false)
    var overageAllowed: Boolean = false
        protected set

    var overageAgreedAt: LocalDateTime? = null
        protected set

    var overageAgreedBy: Long? = null
        protected set

    /** 경고 메일을 하루 한 번까지만 보내려고 */
    var overageWarnedAt: LocalDateTime? = null
        protected set

    /** 월 자동결제 플랜이면 갱신 때 같이 내서 null */
    var overageNextChargeAt: LocalDateTime? = null
        protected set

    /** 같은 결제일에 "3일 뒤 결제" 메일을 두 번 보내지 않게 */
    var overageNoticeFor: LocalDateTime? = null
        protected set

    @Column(nullable = false)
    var overageFailedAttempts: Int = 0
        protected set

    /** 고정 주소 /t/{slug}. 팀을 지우면 비워서 다른 팀이 쓸 수 있게 한다 */
    var slug: String? = null
        protected set

    /** 쉼표로 구분한 소문자 도메인. null = 제한 없음 (Business 관리 기능) */
    @Column(name = "allowed_email_domains")
    var allowedEmailDomainsText: String? = null
        protected set

    val allowedEmailDomains: List<String> get() = allowedEmailDomainsText?.split(',')?.filter { it.isNotBlank() }.orEmpty()

    fun rename(name: String, description: String?) {
        this.name = name.trim().take(100)
        this.description = description?.trim()?.ifBlank { null }?.take(500)
    }

    /** 형식은 서비스가 [normalizeSlug] 로 확인한다 */
    fun changeSlug(slug: String?) {
        this.slug = slug
    }

    fun restrictEmailDomains(domains: Collection<String>) {
        allowedEmailDomainsText = domains.joinToString(",").ifBlank { null }
    }

    /** 제한이 없거나 이메일 도메인이 목록에 있으면 true. 하위 도메인(dev.company.com)도 허용 */
    fun allowsEmail(email: String): Boolean {
        val domains = allowedEmailDomains
        if (domains.isEmpty()) return true
        val host = email.substringAfterLast('@', "").lowercase()
        return domains.any { host == it || host.endsWith(".$it") }
    }

    /** 동의 시각과 사람을 남긴다 */
    fun allowOverage(ownerId: Long, at: LocalDateTime = LocalDateTime.now()) {
        overageAllowed = true
        overageAgreedAt = at
        overageAgreedBy = ownerId
        overageFailedAttempts = 0
    }

    /** 초과한 멤버가 없는지는 서비스가 확인한다 */
    fun disallowOverage() {
        overageAllowed = false
        overageNextChargeAt = null
        overageNoticeFor = null
    }

    fun shouldWarnOverage(now: LocalDateTime = LocalDateTime.now()): Boolean =
        overageWarnedAt?.isAfter(now.minusDays(1)) != true

    fun overageWarned(at: LocalDateTime = LocalDateTime.now()) {
        overageWarnedAt = at
    }

    /** 이미 있으면 그대로 */
    fun scheduleOverage(at: LocalDateTime) {
        if (overageNextChargeAt == null) overageNextChargeAt = at
    }

    fun clearOverageSchedule() {
        overageNextChargeAt = null
        overageFailedAttempts = 0
    }

    fun overageNoticeSent(forChargeAt: LocalDateTime) {
        overageNoticeFor = forChargeAt
    }

    fun overageCharged() {
        overageNextChargeAt = overageNextChargeAt?.plusMonths(1)
        overageFailedAttempts = 0
    }

    fun overageChargeFailed(now: LocalDateTime = LocalDateTime.now()) {
        overageFailedAttempts += 1
        overageNextChargeAt = now.plusDays(1)
    }

    /** 소유자의 다른 팀이 지워지면 그 팀의 한도 초과 설정·결제 일정을 이어받는다 */
    fun takeOverOverage(from: Team) {
        overageAllowed = from.overageAllowed
        overageAgreedAt = from.overageAgreedAt
        overageAgreedBy = from.overageAgreedBy
        overageWarnedAt = from.overageWarnedAt
        overageNextChargeAt = from.overageNextChargeAt
        overageNoticeFor = from.overageNoticeFor
        overageFailedAttempts = from.overageFailedAttempts
    }

    /** 행은 남긴다 (삭제 시각은 edited_dt) */
    fun delete() {
        status = TeamStatus.DELETED
        slug = null
        disallowOverage()
        markDeleted()
    }

    companion object {
        /** 넘으면 한도 초과 허용을 끈다. 새 초대만 막히고 있던 멤버는 그대로 */
        const val MAX_OVERAGE_ATTEMPTS = 3

        const val MAX_EMAIL_DOMAINS = 20
        private val SLUG = Regex("^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$")
        private val DOMAIN = Regex("^(?=.{3,100}$)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$")

        /** 웹 주소와 겹치거나 헷갈리는 이름 */
        private val RESERVED_SLUGS = setOf("app", "api", "admin", "www", "mq", "new", "join", "login", "signup", "settings", "help", "support", "billing")

        /** 비우면 null(주소 없음). 형식이 틀리면 null 이 아니라 예외를 던질 수 있게 Result 로 돌려준다 */
        fun normalizeSlug(raw: String?): Result<String?> {
            val value = raw?.trim()?.lowercase().orEmpty()
            if (value.isEmpty()) return Result.success(null)
            if (!SLUG.matches(value) || "--" in value || value in RESERVED_SLUGS) return Result.failure(IllegalArgumentException(value))
            return Result.success(value)
        }

        /** "@company.com", " Company.COM " 처럼 써도 company.com 으로. 틀린 것이 있으면 실패 */
        fun normalizeDomains(raw: Collection<String>): Result<List<String>> {
            val values = raw.map { it.trim().lowercase().removePrefix("@") }.filter { it.isNotEmpty() }.distinct()
            if (values.size > MAX_EMAIL_DOMAINS || values.any { !DOMAIN.matches(it) }) return Result.failure(IllegalArgumentException(values.joinToString()))
            return Result.success(values)
        }
    }
}

interface TeamRepository {
    fun save(team: Team): Team
    fun findTeamById(id: Long): Team?
    fun countByOwnerIdAndStatus(ownerId: Long, status: TeamStatus): Long
    /** 플랜·인원 한도는 소유자의 팀들을 합쳐서 본다 */
    fun findAllByOwnerIdAndStatus(ownerId: Long, status: TeamStatus): List<Team>
    fun findAllByIdInAndStatus(ids: Collection<Long>, status: TeamStatus): List<Team>
    fun findAllByOverageAllowedTrueAndStatus(status: TeamStatus): List<Team>
    fun findBySlug(slug: String): Team?
}
