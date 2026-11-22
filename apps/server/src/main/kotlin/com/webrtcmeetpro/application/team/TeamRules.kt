package com.webrtcmeetpro.application.team

import com.webrtcmeetpro.common.error.BusinessException
import com.webrtcmeetpro.common.error.ErrorCode
import com.webrtcmeetpro.domain.plan.Plan
import com.webrtcmeetpro.domain.team.Team

/**
 * 이메일 도메인 제한은 관리 기능이 있는 플랜(Business)일 때만 쓴다.
 * 플랜을 내리면 저장된 제한은 남지만 막지 않고, 다시 올리면 그대로 쓰인다.
 * 이미 들어와 있는 팀원은 내보내지 않는다.
 */
internal fun requireAllowedEmail(team: Team, plan: Plan, email: String) {
    if (plan.adminTools && !team.allowsEmail(email)) {
        throw BusinessException(ErrorCode.EMAIL_DOMAIN_NOT_ALLOWED, mapOf("domains" to team.allowedEmailDomains.joinToString(", ") { "@$it" }))
    }
}
