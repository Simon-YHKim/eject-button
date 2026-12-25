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
import androidx.core.graphics.scale

/** The user's [photo], a little darker so that white text stays readable, or [otherwise] without one. */
@Composable
fun callBackground(photo: ImageBitmap?, otherwise: Modifier, blurred: Boolean = false): Modifier {
    if (photo == null) return otherwise
    val picture = remember(photo, blurred) {
        BitmapPainter(if (blurred) photo.asAndroidBitmap().blur().asImageBitmap() else photo)
    }
    return Modifier
        .paint(picture, sizeToIntrinsics = false, contentScale = ContentScale.Crop)
        .background(Color.Black.copy(alpha = 0.35f))
}

/** Halving the size and doubling it again, step by step, is a soft blur on every Android version. */
private fun Bitmap.blur(): Bitmap {
    var result = this
    repeat(6) { result = result.scale((result.width / 2).coerceAtLeast(1), (result.height / 2).coerceAtLeast(1)) }
    repeat(4) { result = result.scale(result.width * 2, result.height * 2) }
    return result
}
