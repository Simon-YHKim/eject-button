package com.ejectbutton.call

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import java.io.File
import java.io.IOException
import java.nio.ByteBuffer

/** Longest side in pixels. Enough for the screen of a large phone. */
private const val MAX_SIZE = 2400

/**
 * The picture that the user chose for the background of a call. It is a copy in the files of the app,
 * because the app may read the original only once.
 */
class CallPhoto(private val context: Context) {
    private val folder = File(context.noBackupFilesDir, "call_photo")

    /** Returns the path of the copy, or null if this phone cannot read [photo] or has no space for it. */
    fun save(photo: Uri): String? {
        val bitmap = try {
            context.contentResolver.openInputStream(photo)?.use { decode(it.readBytes()) }
        } catch (_: IOException) {
            null
        } ?: return null
        folder.mkdirs()
        val copy = File.createTempFile("photo", ".jpg", folder)
        // On a full disk this returns false instead of failing.
        if (copy.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 90, it) }) return copy.path
        copy.delete()
        return null
    }

    /** Deletes the copies the user no longer uses. */
    fun keepOnly(path: String?) {
        folder.listFiles()?.filter { it.path != path }?.forEach { it.delete() }
    }

    private fun decode(photo: ByteArray): Bitmap? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return decodeOld(photo)
        return ImageDecoder.decodeBitmap(ImageDecoder.createSource(ByteBuffer.wrap(photo))) { decoder, info, _ ->
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val scale = MAX_SIZE.toFloat() / maxOf(info.size.width, info.size.height)
            if (scale < 1) {
                // A panorama can be so narrow that nothing would be left of its height.
                val (width, height) = listOf(info.size.width, info.size.height).map { (it * scale).toInt().coerceAtLeast(1) }
                decoder.setTargetSize(width, height)
            }
        }
    }

    /** Android 8 has only smaller sizes in powers of two, and does not turn the photos of a camera. */
    private fun decodeOld(photo: ByteArray): Bitmap? {
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(photo, 0, photo.size, options)
        options.inSampleSize = Integer.highestOneBit(maxOf(options.outWidth, options.outHeight) / MAX_SIZE) * 2
        options.inJustDecodeBounds = false
        val bitmap = BitmapFactory.decodeByteArray(photo, 0, photo.size, options) ?: return null
        val exif = ExifInterface(photo.inputStream())
        val angle = when (exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, 0)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90f
            ExifInterface.ORIENTATION_ROTATE_180 -> 180f
            ExifInterface.ORIENTATION_ROTATE_270 -> 270f
            else -> return bitmap
        }
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, Matrix().apply { setRotate(angle) }, true)
    }

    companion object {
        /** Null without a photo, or if its file is gone. */
        fun load(path: String?): Bitmap? = path?.let(BitmapFactory::decodeFile)
    }
}
