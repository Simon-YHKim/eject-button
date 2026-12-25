package com.ejectbutton.call

import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class PhoneRepliesTest {
    @Test
    fun `a phone that hides its replies has none`() =
        assertEquals(emptyList<String>(), phoneReplies(RuntimeEnvironment.getApplication(), "ko"))
}
