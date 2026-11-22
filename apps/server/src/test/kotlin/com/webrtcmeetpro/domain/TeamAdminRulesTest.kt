package com.webrtcmeetpro.domain

import com.webrtcmeetpro.domain.team.Team
import com.webrtcmeetpro.domain.team.TeamPermission
import com.webrtcmeetpro.domain.team.TeamRole
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class TeamAdminRulesTest {

    @Test
    fun `팀 주소는 소문자·숫자·하이픈 3~30자이고 예약어는 안 된다`() {
        assertEquals("acme-dev", Team.normalizeSlug("  Acme-Dev ").getOrThrow())
        assertNull(Team.normalizeSlug("   ").getOrThrow(), "비우면 주소 없음")
        listOf("ab", "-acme", "acme-", "ac--me", "한글팀", "acme_dev", "a".repeat(31), "admin", "app").forEach {
            assertTrue(Team.normalizeSlug(it).isFailure, it)
        }
    }

    @Test
    fun `이메일 도메인은 골뱅이·대문자를 정리하고 틀린 것이 있으면 실패`() {
        assertEquals(listOf("company.com", "sub.co.kr"), Team.normalizeDomains(listOf("@Company.COM", " sub.co.kr ", "company.com", "")).getOrThrow())
        listOf("company", "-x.com", "a b.com", "x@y.com").forEach { assertTrue(Team.normalizeDomains(listOf(it)).isFailure, it) }
        assertTrue(Team.normalizeDomains((1..21).map { "c$it.com" }).isFailure, "최대 20개")
    }

    @Test
    fun `도메인 제한이 있으면 그 도메인과 하위 도메인만 들어온다`() {
        val team = Team(ownerId = 1, name = "회사")
        assertTrue(team.allowsEmail("anyone@gmail.com"), "제한이 없으면 누구나")

        team.restrictEmailDomains(listOf("company.com"))
        assertTrue(team.allowsEmail("kim@company.com"))
        assertTrue(team.allowsEmail("Lee@Dev.Company.com"))
        assertFalse(team.allowsEmail("kim@gmail.com"))
        assertFalse(team.allowsEmail("kim@evilcompany.com"), "이름 끝만 같은 다른 도메인은 막는다")

        team.restrictEmailDomains(emptyList())
        assertTrue(team.allowsEmail("kim@gmail.com"), "비우면 제한을 푼다")
    }

    @Test
    fun `팀을 지우면 주소를 비워 다른 팀이 쓸 수 있다`() {
        val team = Team(ownerId = 1, name = "회사").apply { changeSlug("acme") }
        team.delete()
        assertNull(team.slug)
    }

    @Test
    fun `팀 설정은 소유자만, 관리 이력은 소유자와 관리자가 본다`() {
        assertTrue(TeamRole.OWNER.can(TeamPermission.MANAGE_TEAM))
        assertFalse(TeamRole.ADMIN.can(TeamPermission.MANAGE_TEAM))
        assertTrue(TeamRole.ADMIN.can(TeamPermission.VIEW_AUDIT_LOG))
        assertFalse(TeamRole.MEMBER.can(TeamPermission.VIEW_AUDIT_LOG))
    }
}
