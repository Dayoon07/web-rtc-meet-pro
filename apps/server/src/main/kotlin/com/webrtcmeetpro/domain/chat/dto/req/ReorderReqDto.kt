package com.webrtcmeetpro.domain.chat.dto.req

import jakarta.validation.constraints.Size

/** 사이드바에서 끌어 놓은 뒤의 카테고리 순서 (위에서부터) */
data class ReorderCategoriesReqDto(
    @field:Size(max = 500) val categoryIds: List<Long> = emptyList(),
)

/** categoryId 안의 채널 순서 (위에서부터). categoryId 가 null 이면 카테고리 없는 채널 */
data class ReorderChannelsReqDto(
    val categoryId: Long? = null,
    @field:Size(max = 1000) val roomIds: List<Long> = emptyList(),
)
