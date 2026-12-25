package com.ejectbutton.call

import android.app.Application
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class DisguiseTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val packages = app.packageManager
    private val disguise = Disguise(app)

    private val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(app.packageName)

    private fun launcherIcons() = packages.queryIntentActivities(launcher, 0).map { it.activityInfo.name }

    @Test
    fun `there is always exactly one icon`() {
        assertEquals("none", disguise.current())
        assertEquals(listOf("com.ejectbutton.MainActivity"), launcherIcons())

        val names = listOf("calculator" to "Calculator", "memo" to "Memo", "weather" to "Weather", "clock" to "Clock")
        for ((id, name) in names) {
            disguise.set(id)
            assertEquals(id, disguise.current())
            assertEquals(listOf("com.ejectbutton.launcher.$name"), launcherIcons())
        }

        disguise.set("none")
        assertEquals("none", disguise.current())
        assertEquals(listOf("com.ejectbutton.MainActivity"), launcherIcons())
    }

    @Test
    fun `keeps the icon that was chosen in the old app`() {
        fun set(name: String, state: Int) =
            packages.setComponentEnabledSetting(ComponentName(app, name), state, PackageManager.DONT_KILL_APP)
        set("com.ejectbutton.MainActivity", COMPONENT_ENABLED_STATE_DISABLED)
        set("com.ejectbutton.launcher.Memo", COMPONENT_ENABLED_STATE_ENABLED)
        assertEquals("memo", disguise.current())
    }
}
