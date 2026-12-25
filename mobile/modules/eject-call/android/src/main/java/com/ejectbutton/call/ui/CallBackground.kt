package com.ejectbutton.call.ui

import android.graphics.Bitmap
import androidx.compose.foundation.background
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.paint
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.painter.BitmapPainter
import androidx.compose.ui.layout.ContentScale
import androidx.core.graphics.blue
import androidx.core.graphics.green
import androidx.core.graphics.red
import androidx.core.graphics.scale

/** The user's [photo], as dark as white text needs it, or [otherwise] without one. */
@Composable
fun callBackground(photo: ImageBitmap?, otherwise: Modifier, blurred: Boolean = false): Modifier {
    if (photo == null) return otherwise
    val small = remember(photo) { photo.asAndroidBitmap().shrink(6) }
    val shade = remember(small) { shade(small.shrink(3)) }
    val picture = remember(photo, blurred) { BitmapPainter(if (blurred) small.grow(4).asImageBitmap() else photo) }
    return Modifier
        .paint(picture, sizeToIntrinsics = false, contentScale = ContentScale.Crop)
        .background(Color.Black.copy(alpha = shade))
}

/** With this brightness text that is 85 % white has a contrast of 5:1, and 4.5:1 on a light card. */
private const val MAX_BRIGHTNESS = 0.36f

/** How much black makes the brightest part of the photo dark enough. [parts] has one pixel for each part. */
private fun shade(parts: Bitmap): Float {
    val pixels = IntArray(parts.width * parts.height)
    parts.getPixels(pixels, 0, parts.width, 0, 0, parts.width, parts.height)
    val brightest = pixels.maxOf { (0.299f * it.red + 0.587f * it.green + 0.114f * it.blue) / 255 }
    return (1 - MAX_BRIGHTNESS / brightest.coerceAtLeast(0.01f)).coerceIn(0.2f, 1f)
}

/** Shrinking step by step takes every pixel into account. Growing the result again is a soft blur. */
private fun Bitmap.shrink(times: Int) = (1..times).fold(this) { picture, _ ->
    picture.scale((picture.width / 2).coerceAtLeast(1), (picture.height / 2).coerceAtLeast(1))
}

private fun Bitmap.grow(times: Int) = (1..times).fold(this) { picture, _ ->
    picture.scale(picture.width * 2, picture.height * 2)
}
