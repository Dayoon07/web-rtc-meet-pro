package com.webrtcmeetpro.domain.team.dto.req

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

/** slug 를 비우면 고정 주소를 없앤다 */
data class UpdateTeamReqDto(
    @field:NotBlank @field:Size(max = 100) val name: String,
    @field:Size(max = 500) val description: String? = null,
    @field:Size(max = 30) val slug: String? = null,
)
