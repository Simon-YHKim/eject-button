package com.ejectbutton.call

import android.content.Context
import android.media.MediaPlayer
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File
import java.io.IOException

private val NOT_IN_FILE_NAMES = Regex("[/\\\\:]")
/** A name of a file has at most 255 bytes, and a letter up to four. */
private const val MAX_NAME_LENGTH = 60

/**
 * The sound file that the user chose as a ringtone. It is a copy in the files of the app, because the
 * original may be in the cloud or gone when the phone rings.
 */
class OwnRingtone(private val context: Context) {
    private val folder = File(context.noBackupFilesDir, "ringtone")

    /** Returns the address of the copy, which replaces the last one, or null if this phone cannot play [sound]. */
    fun save(sound: Uri): String? {
        val copy = File.createTempFile("ringtone", null, context.cacheDir)
        try {
            context.contentResolver.openInputStream(sound)?.use { input -> copy.outputStream().use(input::copyTo) }
            MediaPlayer().run {
                try {
                    setDataSource(copy.path)
                    prepare()
                } finally {
                    release()
                }
            }
            folder.deleteRecursively()
            folder.mkdirs()
            val saved = File(folder, name(sound))
            return if (copy.renameTo(saved)) "${Uri.fromFile(saved)}" else null
        } catch (_: IOException) {
            return null
        } finally {
            copy.delete()
        }
    }

    private fun name(sound: Uri): String {
        val name = context.contentResolver.query(sound, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null }
            ?: sound.lastPathSegment.orEmpty()
        val file = File(name.replace(NOT_IN_FILE_NAMES, " "))
        return "${file.nameWithoutExtension.take(MAX_NAME_LENGTH)}.${file.extension}"
    }
}
