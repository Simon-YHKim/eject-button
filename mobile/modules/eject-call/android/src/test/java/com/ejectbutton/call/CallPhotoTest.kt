package com.ejectbutton.call

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.media.ExifInterface
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [27, 35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CallPhotoTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val photos = CallPhoto(context)

    /** Red on the left, blue on the right. */
    private fun picture(width: Int, height: Int): File {
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        bitmap.eraseColor(Color.BLUE)
        bitmap.setPixels(IntArray(width / 2 * height) { Color.RED }, 0, width / 2, 0, 0, width / 2, height)
        return File(context.cacheDir, "picked.jpg").apply {
            outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 95, it) }
        }
    }

    @Test
    fun `keeps a copy that is not larger than a screen`() {
        val picked = picture(4000, 3000)
        val path = photos.save(Uri.fromFile(picked))
        picked.delete()

        val copy = CallPhoto.load(path)!!
        assertTrue("${copy.width}", copy.width in 1200..2400)
        assertEquals(4f / 3, copy.width.toFloat() / copy.height, 0.01f)
        assertTrue(Color.red(copy.getPixel(10, 10)) > 200)
    }

    @Test
    fun `turns a photo that the camera saved sideways`() {
        val picked = picture(400, 300)
        ExifInterface(picked.path).apply {
            setAttribute(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_ROTATE_90.toString())
            saveAttributes()
        }
        val copy = CallPhoto.load(photos.save(Uri.fromFile(picked)))!!
        assertEquals(300 to 400, copy.width to copy.height)
        assertTrue(Color.red(copy.getPixel(150, 10)) > 200) // What was left is now on top.
    }

    @Test
    fun `a file that is no picture gives nothing`() {
        val text = File(context.cacheDir, "picked.jpg").apply { writeText("hello") }
        assertNull(photos.save(Uri.fromFile(text)))
        val missing = File(context.cacheDir, "missing.jpg")
        assertNull(photos.save(Uri.fromFile(missing)))
        assertNull(CallPhoto.load(null))
        assertNull(CallPhoto.load(missing.path))
    }

    @Test
    fun `only the chosen copy stays on the phone`() {
        val old = photos.save(Uri.fromFile(picture(40, 30)))!!
        val new = photos.save(Uri.fromFile(picture(40, 30)))!!
        photos.keepOnly(new)
        assertFalse(File(old).exists())
        assertTrue(File(new).exists())
        photos.keepOnly(null)
        assertFalse(File(new).exists())
    }
}
