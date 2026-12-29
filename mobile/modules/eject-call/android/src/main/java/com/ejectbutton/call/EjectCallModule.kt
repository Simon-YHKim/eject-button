package com.ejectbutton.call

import android.app.Activity
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.media.RingtoneManager
import android.net.Uri
import android.provider.Settings
import android.view.Window
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.OpenDocument
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.core.content.IntentCompat
import androidx.core.net.toUri
import com.ejectbutton.call.ui.CallPreviewView
import com.ejectbutton.call.ui.CallStyles
import com.facebook.react.bridge.ReactContext
import com.facebook.react.interfaces.ExtraWindowEventListener
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

private const val STATE_CHANGE = "onStateChange"
private const val VOLUME_STEP = "onVolumeStep"
private const val HISTORY_CHANGE = "onHistoryChange"

/** The longest delay the app offers. An alarm would allow any. */
private const val MAX_DELAY_SECONDS = 9_999

/** Implements src/EjectCallModule.ts and src/CallPreview.tsx. What the values mean is in src/types.ts. */
class EjectCallModule : Module() {
    private val context: Context
        get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    private val controller get() = CallController.get(context)
    private val analytics by lazy { Analytics(context) }
    private val disguise by lazy { Disguise(context) }
    private val permissions by lazy { Permissions(context, controller) }
    private lateinit var photoPicker: AppContextActivityResultLauncher<String, Uri?>
    private lateinit var ringtonePicker: AppContextActivityResultLauncher<String, Map<String, Any?>?>
    private lateinit var soundFilePicker: AppContextActivityResultLauncher<String, Uri?>

    /** Plays the ringtones in the settings. Lives on the main thread. */
    private val preview by lazy { Ringer(context) }

    /** What the list of the phone marks. It does not know our sounds. */
    private fun chosenRingtone(): String {
        val settings = controller.settings.read()
        if (settings["ringtone"] == false) return ""
        val sound = settings["ringtoneSound"] as String?
        return sound?.takeIf { it.startsWith(ContentResolver.SCHEME_CONTENT) } ?: "$PHONE_RINGTONE"
    }

    override fun definition() = ModuleDefinition {
        Name("EjectCall")
        Events(STATE_CHANGE, VOLUME_STEP, HISTORY_CHANGE)

        OnCreate {
            // The first value is what `getState` returns.
            appContext.mainQueue.launch {
                controller.state.drop(1).collect {
                    if (it.phase >= Phase.RINGING) preview.close()
                    sendEvent(STATE_CHANGE, it.toJs())
                }
            }
            appContext.mainQueue.launch {
                controller.history.changes.collect { sendEvent(HISTORY_CHANGE, emptyMap<String, Any>()) }
            }
            (context as ReactContext).addExtraWindowEventListener(object : ExtraWindowEventListener {
                override fun onExtraWindowCreate(window: Window) = controller.volumeKeys.listenTo(window)
                override fun onExtraWindowDestroy(window: Window) = Unit
            })
        }
        RegisterActivityContracts {
            photoPicker = registerForActivityResult(PhotoPicker)
            ringtonePicker = registerForActivityResult(RingtonePicker)
            soundFilePicker = registerForActivityResult(SoundFilePicker)
        }
        OnActivityEntersForeground {
            permissions.onReturn()
            controller.resume()
        }
        OnActivityEntersBackground {
            permissions.onLeave()
            preview.close()
        }
        OnDestroy { controller.volumeKeys.recorder = null }

        Function("getState") { controller.state.value.toJs() }
        Function("getCapabilities") {
            val systemStyle = if (controller.phoneApp.isAvailable) listOf(SYSTEM_STYLE) else emptyList()
            mapOf(
                "callStyles" to listOf("auto") + systemStyle + CallStyles.all.map { it.id },
                "autoStyle" to CallStyles.autoId(context),
                "backgroundTriggers" to controller.triggers().map { it.id },
                "disguises" to disguise.all,
                "maxCallDelaySeconds" to MAX_DELAY_SECONDS,
                "ringtones" to APP_SOUNDS.keys.toList(),
                "ringtoneSources" to listOf("phone", "file"),
            )
        }

        Function("setProfile") { profile: Map<String, Any?> -> controller.setProfile(JSONObject(profile)) }
        AsyncFunction("startCall") { controller.start(Trigger.BUTTON).id }.runOnQueue(Queues.MAIN)
        AsyncFunction("arm") { trigger: String ->
            (Trigger.of(trigger)?.let(controller::arm) ?: StartResult.UNSUPPORTED).id
        }.runOnQueue(Queues.MAIN)
        Function("answer") { Unit }
        Function("cancel") {
            appContext.mainQueue.launch { controller.cancel() }
            Unit // Not the job, which JavaScript cannot receive.
        }

        Function("setVolumeRecording") { enabled: Boolean ->
            controller.volumeKeys.recorder =
                if (enabled) { step -> sendEvent(VOLUME_STEP, mapOf("step" to step.name)) } else null
        }

        Function("getPermission") { permission: String -> permissions.status(permission) }
        AsyncFunction("requestPermission") Coroutine { permission: String ->
            val dialogs = appContext.permissions ?: throw Exceptions.PermissionsModuleNotFound()
            permissions.request(permission, appContext.throwingActivity, dialogs)
        }

        Function("getSettings") { controller.settings.read() }
        Function("updateSettings") { patch: Map<String, Any?> -> controller.settings.update(patch) }

        AsyncFunction("pickCallPhoto") Coroutine { ->
            photoPicker.launch(IMAGES)?.let { photo ->
                withContext(Dispatchers.IO) { CallPhoto(context).save(photo) } ?: throw UnreadablePhotoException()
            }
        }

        AsyncFunction("pickRingtone") Coroutine { source: String ->
            if (source == "phone") return@Coroutine ringtonePicker.launch(chosenRingtone())
            soundFilePicker.launch(AUDIO)?.let { file ->
                val sound = withContext(Dispatchers.IO) { OwnRingtone(context).save(file) }
                mapOf("ringtone" to true, "ringtoneSound" to (sound ?: throw UnplayableSoundException()))
            }
        }
        Function("getRingtoneName") { sound: String -> ringtoneName(context, sound) }
        Function("playRingtone") { sound: String? ->
            appContext.mainQueue.launch { if (controller.state.value.phase < Phase.RINGING) preview.play(sound, loops = false) }
            Unit
        }
        Function("stopRingtone") {
            appContext.mainQueue.launch { preview.close() }
            Unit
        }

        Function("getHistory") { controller.history.list() }
        Function("clearHistory") { controller.history.clear() }

        Function("getDisguise") { disguise.current() }
        AsyncFunction("setDisguise") { name: String -> disguise.set(name) }

        Function("logEvent") { name: String, params: Map<String, Any?> -> analytics.log(name, params) }
        Function("setAnalyticsEnabled") { enabled: Boolean -> analytics.setEnabled(enabled) }

        View(CallPreviewView::class) {
            // Not `style`: a native prop with that name would take the layout style of the view away.
            Prop("callStyle") { view: CallPreviewView, style: String -> view.setStyle(style) }
            Prop("callerName") { view: CallPreviewView, name: String -> view.setCallerName(name) }
            Prop("callerLabel") { view: CallPreviewView, label: String -> view.setCallerLabel(label) }
            Prop("photo") { view: CallPreviewView, path: String? -> view.setPhoto(path) }
            Prop("phase") { view: CallPreviewView, phase: String -> view.setPhase(phase) }
            Prop("strings") { view: CallPreviewView, strings: Map<String, Any?> ->
                view.setStrings(callStrings(JSONObject(strings)))
            }
        }
    }
}

private val PHONE_RINGTONE: Uri = Settings.System.DEFAULT_RINGTONE_URI

/** The ringtones of the phone, which it plays while the user chooses. The empty text stands for silence. */
private object RingtonePicker : AppContextActivityResultContract<String, Map<String, Any?>?> {
    override fun createIntent(context: Context, input: String): Intent =
        Intent(RingtoneManager.ACTION_RINGTONE_PICKER)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_RINGTONE)
            // The list of Google shows these two only on request.
            .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, true)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_DEFAULT_URI, PHONE_RINGTONE)
            .putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, input.ifEmpty { null }?.toUri())

    /** Part of the settings, or null if the user went back. */
    override fun parseResult(input: String, resultCode: Int, intent: Intent?): Map<String, Any?>? {
        if (resultCode != Activity.RESULT_OK || intent == null) return null
        val sound = IntentCompat.getParcelableExtra(intent, RingtoneManager.EXTRA_RINGTONE_PICKED_URI, Uri::class.java)
        return mapOf("ringtone" to (sound != null), "ringtoneSound" to sound?.takeIf { it != PHONE_RINGTONE }?.toString())
    }
}

private const val IMAGES = "image/*"

/** The photo picker of the system. It needs no permission, because the app gets only the chosen picture. */
private object PhotoPicker : AppContextActivityResultContract<String, Uri?> {
    private val picker = PickVisualMedia()

    override fun createIntent(context: Context, input: String) =
        picker.createIntent(context, PickVisualMediaRequest(PickVisualMedia.SingleMimeType(input)))

    override fun parseResult(input: String, resultCode: Int, intent: Intent?) = picker.parseResult(resultCode, intent)
}

private const val AUDIO = "audio/*"

private object SoundFilePicker : AppContextActivityResultContract<String, Uri?> {
    private val picker = OpenDocument()

    override fun createIntent(context: Context, input: String) = picker.createIntent(context, arrayOf(input))

    override fun parseResult(input: String, resultCode: Int, intent: Intent?) = picker.parseResult(resultCode, intent)
}

private class UnplayableSoundException : CodedException("This phone cannot play the sound")

private class UnreadablePhotoException : CodedException("This phone cannot read the picture")
