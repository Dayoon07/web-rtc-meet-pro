package com.webrtcmeetpro.domain.team.dto.req

import jakarta.validation.constraints.Size

/** 비우면 제한을 푼다 */
data class EmailDomainsReqDto(
    @field:Size(max = 20) val domains: List<String> = emptyList(),
)
