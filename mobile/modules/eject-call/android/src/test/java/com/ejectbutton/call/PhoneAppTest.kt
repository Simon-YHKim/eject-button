package com.ejectbutton.call

import android.Manifest
import android.app.Activity
import android.app.Application
import android.content.ComponentName
import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.media.AudioManager
import android.net.Uri
import android.os.Looper
import android.provider.ContactsContract
import android.telecom.Connection
import android.telecom.DisconnectCause
import android.telecom.PhoneAccount
import android.telecom.TelecomManager
import android.view.inspector.WindowInspector
import androidx.test.core.app.ApplicationProvider
import com.ejectbutton.call.Trigger.BUTTON
import com.ejectbutton.call.Trigger.VOLUME
import java.lang.reflect.Proxy
import java.time.Duration
import kotlinx.coroutines.DelicateCoroutinesApi
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.GlobalScope
import kotlinx.coroutines.async
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowChoreographer
import org.robolectric.shadows.ShadowSettings
import expo.modules.interfaces.permissions.Permissions as SystemDialogs

/** The style `system`: the phone app shows the call. */
@RunWith(RobolectricTestRunner::class)
class PhoneAppTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val telecom = shadowOf(app.getSystemService(TelecomManager::class.java))
    private val controller = CallController(app) { _, _ -> }
    private val service by lazy { Robolectric.buildService(CallService::class.java).create() }
    private var starts = 0

    private val phase get() = controller.state.value.phase
    private val reasons get() = controller.history.list().map { it["reason"] }
    private val drawnCalls get() = WindowInspector.getGlobalWindowViews().size

    @Before
    fun setUp() {
        ShadowChoreographer.setPaused(true) // The call screens animate forever.
        telecom.setDefaultDialerPackage("com.example.dialer")
        CallController.instance = controller
        controller.setProfile(profileJson(style = "system"))
        controller.phoneApp.register("Mobile")
        switchAccount(true)
    }

    @After
    fun tearDown() {
        service.destroy()
        CallController.instance = null
    }

    private fun switchAccount(on: Boolean) = telecom.enablePhoneAccount(controller.phoneApp.account, on)

    private fun settle(seconds: Long = 0) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(seconds))

    /** The names in the address book for any number. */
    private fun contacts(vararg names: String) =
        Robolectric.buildContentProvider(Contacts::class.java).create(ContactsContract.AUTHORITY).get()
            .also { it.names = names.toList() }

    /** Starts a call and lets the phone app ask for it. */
    private fun ring(): Connection {
        assertEquals(StartResult.OK, controller.start(BUTTON))
        runService()
        return telecom.allowIncomingCall(telecom.onlyIncomingCall)!!
    }

    private fun runService() {
        service.startCommand(0, ++starts)
        settle()
    }

    private fun assertEnded(connection: Connection, cause: Int) {
        settle()
        assertEquals(Connection.STATE_DISCONNECTED, connection.state)
        assertEquals(cause, connection.disconnectCause.code)
        assertEquals(Phase.IDLE, phase)
    }

    @Test
    fun `the phone app shows the call, without the overlay permission`() {
        ShadowSettings.setCanDrawOverlays(false)
        val connection = ring()
        assertEquals(Connection.STATE_RINGING, connection.state)
        assertEquals("sip:Mom", connection.address.toString())
        assertEquals(0, drawnCalls)
        assertNull(shadowOf(app).nextStartedActivity)

        connection.onAnswer()
        assertEquals(Connection.STATE_ACTIVE, connection.state)
        assertEquals(Phase.IN_CALL, phase)
        settle(42)
        connection.onDisconnect()
        assertEnded(connection, DisconnectCause.LOCAL)
        assertEquals(42, controller.history.list().single()["durationSeconds"])
        assertEquals(1, controller.settings.read()["callCount"])
    }

    @Test
    fun `the phone app looks up the name of a contact`() {
        contacts("Dad", "Mom")
        controller.setProfile(profileJson(style = "system", contactNumber = "+82 10-1234-5678"))
        val connection = ring()
        assertEquals("+82 10-1234-5678", connection.address.schemeSpecificPart)
        assertNull("Samsung would show the name twice", connection.callerDisplayName)
    }

    @Test
    fun `the phone app gets the name when the contact is gone`() {
        contacts()
        controller.setProfile(profileJson(style = "system", contactNumber = "010-1234-5678"))
        assertEquals("Mom", ring().callerDisplayName)
    }

    @Test
    fun `the phone app gets the name when the contact has another one`() {
        contacts("Kim")
        controller.setProfile(profileJson(style = "system", contactNumber = "010-1234-5678"))
        assertEquals("Mom", ring().callerDisplayName)
    }

    @Test
    fun `the phone app gets the name when we may not read the contacts`() {
        contacts("Mom").refuses = true
        controller.setProfile(profileJson(style = "system", contactNumber = "010-1234-5678"))
        assertEquals("Mom", ring().callerDisplayName)
    }

    @Test
    fun `the Galaxy phone app gets the number, because it shows no other address`() {
        telecom.setDefaultDialerPackage("com.samsung.android.dialer")
        fun address(label: String): String {
            controller.setProfile(profileJson(style = "system", labels = listOf(label)))
            assertEquals(StartResult.OK, controller.start(BUTTON))
            runService()
            val connection = telecom.allowIncomingCall(telecom.lastIncomingCall)!!
            connection.onReject()
            settle()
            return Uri.decode(connection.address.toString())
        }
        assertEquals("tel:010-1234-5678", address("010-1234-5678"))
        assertEquals("tel:(312) 555-0137", address("(312) 555-0137"))
        assertEquals("tel:312.555.0137", address("312.555.0137"))
        assertEquals("tel:030/1234567", address("030/1234567"))
        assertEquals("tel:010-1234-5678", address("휴대전화 010-1234-5678"))
        assertEquals("sip:Mom", address("Mobile"))
        assertEquals("an emergency number", "sip:Mom", address("112"))
    }

    @Test
    fun `declining ends the call`() {
        val connection = ring()
        connection.onReject()
        assertEnded(connection, DisconnectCause.REJECTED)
        assertEquals(listOf("declined"), reasons)
    }

    @Test
    fun `declining with a message ends the call too`() {
        val connection = ring()
        connection.onReject("Can't talk now")
        assertEnded(connection, DisconnectCause.REJECTED)
    }

    @Test
    fun `the system leaves the message to us, so it sends no real SMS`() {
        val sendsItself = Connection.CAPABILITY_CAN_SEND_RESPONSE_VIA_CONNECTION
        assertEquals(sendsItself, ring().connectionCapabilities and sendsItself)
    }

    @Test
    fun `declining with a reason ends the call too`() {
        val connection = ring()
        connection.onReject(android.telecom.Call.REJECT_REASON_DECLINED)
        assertEnded(connection, DisconnectCause.REJECTED)
    }

    @Test
    fun `nobody answers`() {
        val connection = ring()
        settle(45)
        assertEnded(connection, DisconnectCause.MISSED)
        assertEquals(listOf("missed"), reasons)
    }

    @Test
    fun `a call that was cancelled before the phone app asks does not ring`() {
        controller.start(BUTTON)
        runService()
        controller.cancel()
        settle()
        val connection = telecom.allowIncomingCall(telecom.onlyIncomingCall)!!
        assertEquals(Connection.STATE_DISCONNECTED, connection.state)
        assertEquals(0, controller.settings.read()["callCount"])
    }

    @Test
    fun `a real call that already rings ends ours`() {
        controller.start(BUTTON)
        runService()
        telecom.denyIncomingCall(telecom.onlyIncomingCall)
        settle()
        assertEquals(listOf("realCall"), reasons)
    }

    @Test
    fun `we draw the call when the account is off`() {
        ShadowSettings.setCanDrawOverlays(true)
        switchAccount(false)
        controller.start(BUTTON)
        runService()
        assertTrue(telecom.allIncomingCalls.isEmpty())
        assertEquals(1, drawnCalls)
    }

    @Test
    fun `without the account the overlay permission is needed`() {
        ShadowSettings.setCanDrawOverlays(false)
        controller.setProfile(profileJson(style = "system", pattern = listOf("UP", "UP")))
        assertEquals(StartResult.OK, controller.arm(VOLUME))
        switchAccount(false)
        assertEquals(StartResult.NEEDS_OVERLAY, controller.arm(VOLUME))
        assertEquals(StartResult.NEEDS_OVERLAY, controller.start(BUTTON))
    }

    @Test
    fun `our own call does not count as a real one`() {
        val connection = ring()
        val audio = app.getSystemService(AudioManager::class.java)
        audio.mode = AudioManager.MODE_RINGTONE
        settle(1)
        assertEquals(Phase.RINGING, phase)
        connection.onAnswer()
        audio.mode = AudioManager.MODE_IN_COMMUNICATION
        settle(1)
        assertEquals(Phase.IN_CALL, phase)
    }

    // The account

    @Test
    fun `the account never takes part in calls that the user makes`() {
        val account = telecom.allPhoneAccounts.single()
        assertEquals(listOf(PhoneAccount.SCHEME_SIP), account.supportedUriSchemes)
        assertEquals("Mobile", account.label)
    }

    @Test
    fun `the name of the account follows the language`() {
        controller.setProfile(profileJson(accountName = "휴대전화"))
        assertEquals("휴대전화", telecom.allPhoneAccounts.single().label)
    }

    @Test
    fun `the account is not on the list of those who do not use it`() {
        telecom.clearAccountsForPackage(app.packageName)
        controller.setProfile(profileJson(accountName = "휴대전화"))
        assertEquals(0, telecom.allPhoneAccountsCount)
    }

    private val permissions = Permissions(app, controller)
    private fun status() = permissions.status("callingAccount")

    @Test
    fun `the switch is a permission`() {
        assertEquals("granted", status())
        switchAccount(false)
        assertEquals("denied", status())
        switchAccount(true)
        telecom.setReadPhoneStatePermission(false)
        assertEquals("the system does not tell", "denied", status())
        telecom.setDefaultDialerPackage(null)
        assertEquals("unavailable", status())
    }

    @OptIn(DelicateCoroutinesApi::class, ExperimentalCoroutinesApi::class)
    @Test
    fun `asking for it opens the list of accounts and waits for the user`() {
        telecom.clearAccountsForPackage(app.packageName)
        shadowOf(app).grantPermissions(Manifest.permission.READ_PHONE_STATE)
        val activity = Robolectric.buildActivity(Activity::class.java).setup().get()

        val answer = GlobalScope.async(Dispatchers.Unconfined) {
            permissions.request("callingAccount", activity, noDialogs)
        }
        assertEquals(
            "com.android.server.telecom.settings.EnableAccountPreferenceActivity",
            shadowOf(activity).nextStartedActivity.component?.className,
        )
        assertEquals("the user can find it there", 1, telecom.allPhoneAccountsCount)

        permissions.onLeave()
        assertFalse(answer.isCompleted)
        switchAccount(true)
        permissions.onReturn()
        assertEquals("granted", answer.getCompleted())
    }

    @OptIn(DelicateCoroutinesApi::class, ExperimentalCoroutinesApi::class)
    @Test
    fun `Android 17 has the list of accounts in another app`() {
        val list = ComponentName(
            "com.google.android.telecomui",
            "com.android.server.telecomui.settings.EnableAccountPreferenceActivity",
        )
        shadowOf(app).checkActivities(true)
        shadowOf(app.packageManager).addActivityIfNotPresent(list)
        telecom.clearAccountsForPackage(app.packageName)
        shadowOf(app).grantPermissions(Manifest.permission.READ_PHONE_STATE)
        val activity = Robolectric.buildActivity(Activity::class.java).setup().get()

        val answer = GlobalScope.async(Dispatchers.Unconfined) {
            permissions.request("callingAccount", activity, noDialogs)
        }
        assertEquals(list, shadowOf(activity).nextStartedActivity.component)
        answer.cancel()
    }

    private val noDialogs =
        Proxy.newProxyInstance(javaClass.classLoader, arrayOf(SystemDialogs::class.java)) { _, method, _ ->
            error("The phone permission is granted, but ${method.name} was called")
        } as SystemDialogs
}

class Contacts : ContentProvider() {
    var names = emptyList<String>()
    var refuses = false

    override fun onCreate() = true

    override fun query(uri: Uri, columns: Array<String>?, where: String?, args: Array<String>?, order: String?): Cursor {
        if (refuses) throw SecurityException()
        return MatrixCursor(columns).also { rows -> names.forEach { rows.addRow(arrayOf(it)) } }
    }

    override fun getType(uri: Uri) = null
    override fun insert(uri: Uri, values: ContentValues?) = null
    override fun delete(uri: Uri, where: String?, args: Array<String>?) = 0
    override fun update(uri: Uri, values: ContentValues?, where: String?, args: Array<String>?) = 0
}
