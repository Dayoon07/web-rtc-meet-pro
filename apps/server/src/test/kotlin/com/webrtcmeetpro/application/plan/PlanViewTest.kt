package com.webrtcmeetpro.application.plan

import com.webrtcmeetpro.config.properties.AiProperties
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals

/** 서버에 없는 AI 기능을 요금제 카드에 보여 주지 않는다 */
class PlanViewTest {
    private val business = testPlan("BUSINESS", 49_900, 3).apply {
        aiNotesMinutes = 3000
        liveCaptionMinutes = 600
    }

    @Test
    fun `AI 가 없으면 회의록·자막 시간을 0 으로 보낸다`() {
        val view = PlanFakes(listOf(business)).planService(ai = AiProperties(provider = "none")).view(business)
        assertEquals(0, view.aiNotesMinutes)
        assertEquals(0, view.liveCaptionMinutes)
    }

    @Test
    fun `AI 를 켜면 회의록은 보이고 자막은 따로 켜야 보인다`() {
        val ollama = AiProperties(provider = "ollama", ollama = AiProperties.Ollama(url = "http://ollama:11434"))
        val notesOnly = PlanFakes(listOf(business)).planService(ai = ollama).view(business)
        assertEquals(3000, notesOnly.aiNotesMinutes)
        assertEquals(0, notesOnly.liveCaptionMinutes)

        val both = PlanFakes(listOf(business)).planService(ai = ollama.copy(liveCaptions = true)).view(business)
        assertEquals(600, both.liveCaptionMinutes)
    }
}
