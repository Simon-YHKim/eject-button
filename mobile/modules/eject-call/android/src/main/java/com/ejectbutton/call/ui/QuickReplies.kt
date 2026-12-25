package com.ejectbutton.call.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp

/*
 * The list behind "Send message". On a real phone a reply declines the call and is sent to the caller.
 * Here it only declines: nobody called, so nothing may be sent.
 */

/** As in the phone app of Google. Sizes and colours were measured in Android 16. */
@Composable
fun BoxScope.PixelReplies(
    isOpen: Boolean,
    ui: CallUi,
    insets: PaddingValues,
    dark: Boolean,
    onClose: () -> Unit,
    onReply: () -> Unit,
) = ReplySheet(isOpen, ui, Color(0x99000000), dark, onClose, onReply) { _, reply ->
    val color = if (dark) Color(0xFFE8EAED) else Color(0xFF202124)
    Column(
        Modifier
            .widthIn(max = MaxWidth)
            .card(RoundedCornerShape(topStart = 8.dp, topEnd = 8.dp), if (dark) Color(0xFF313235) else Color.White)
            .padding(bottom = insets.calculateBottomPadding())
            .padding(vertical = 8.dp),
    ) {
        for (text in ui.replies) Reply(text, color, 16.sp, 15.dp, reply)
    }
}

/** As on a Galaxy: a card that the [handle] pulls up. Sizes and colours are those of One UI 9. */
@Composable
fun BoxScope.OneUiReplies(
    isOpen: Boolean,
    ui: CallUi,
    insets: PaddingValues,
    onClose: () -> Unit,
    onReply: () -> Unit,
    handle: @Composable (Modifier) -> Unit,
) {
    val dark = isSystemInDarkTheme()
    ReplySheet(isOpen, ui, Color(0xA6000000), dark, onClose, onReply) { close, reply ->
        Column(
            Modifier
                .padding(insets)
                .padding(start = 10.dp, end = 10.dp, bottom = 16.dp)
                .widthIn(max = MaxWidth),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            handle(Modifier.repliesHandle(ui, isOpen = true, close))
            Column(
                Modifier
                    .weight(1f, fill = false)
                    .card(RoundedCornerShape(26.dp), if (dark) Color(0xFF252528) else Color(0xFFFCFCFF)),
            ) {
                ui.replies.forEachIndexed { index, text ->
                    if (index > 0) Divider(if (dark) Color(0xFF3A3A3D) else Color(0xFFE4E4E7))
                    Reply(text, if (dark) Color(0xFFFCFCFF) else Color(0xFF010102), 17.sp, 14.dp, reply)
                }
            }
        }
    }
}

/** Opens the list with a tap or a swipe up, and closes it with a tap or a swipe down. */
fun Modifier.repliesHandle(ui: CallUi, isOpen: Boolean, onToggle: () -> Unit): Modifier =
    if (ui.replies.isEmpty()) this
    else clickable(interactionSource = null, indication = null, role = Role.Button, onClick = onToggle)
        .semantics { contentDescription = ui.strings.sendMessage }
        .pointerInput(isOpen) {
            detectVerticalDragGestures { _, amount -> if (if (isOpen) amount > 0 else amount < 0) onToggle() }
        }

private val MaxWidth = 480.dp

/** Slides up over the dimmed call. A tap beside it or the back button closes it. */
@Composable
private fun BoxScope.ReplySheet(
    isOpen: Boolean,
    ui: CallUi,
    scrim: Color,
    dark: Boolean,
    onClose: () -> Unit,
    onReply: () -> Unit,
    content: @Composable (close: () -> Unit, reply: () -> Unit) -> Unit,
) {
    BackHandler(isOpen, onClose)
    // It leaves fast: until it is gone, it takes the taps meant for accept and decline.
    AnimatedVisibility(isOpen, Modifier.matchParentSize(), enter = fadeIn(), exit = fadeOut(tween(LEAVE_MILLIS))) {
        // The second tap of a double tap on "Send message" must not hang up or close the list again.
        fun atRest(action: () -> Unit) = { if (transition.currentState == transition.targetState) action() }
        Box(Modifier.semantics { paneTitle = ui.strings.sendMessage }, contentAlignment = Alignment.BottomCenter) {
            Box(
                Modifier
                    .fillMaxSize()
                    .background(scrim)
                    .clickable(interactionSource = null, indication = null, onClick = atRest(onClose))
                    .semantics { contentDescription = ui.strings.hide },
            )
            Box(Modifier.animateEnterExit(slideInVertically { it }, slideOutVertically(tween(LEAVE_MILLIS)) { it })) {
                CompositionLocalProvider(LocalIndication provides ripple(color = if (dark) Color.White else Color.Black)) {
                    content(atRest(onClose), atRest(onReply))
                }
            }
        }
    }
}

private const val LEAVE_MILLIS = 150

/** Scrolls when it does not fit. A tap between two replies does nothing. */
@Composable
private fun Modifier.card(shape: Shape, color: Color) = clip(shape)
    .background(color)
    .pointerInput(Unit) { detectTapGestures {} }
    .verticalScroll(rememberScrollState())

@Composable
private fun Reply(text: String, color: Color, size: TextUnit, padding: Dp, onClick: () -> Unit) = BasicText(
    text.keepWords(),
    Modifier
        .fillMaxWidth()
        .callButton(text, RectangleShape, onClick = onClick)
        .padding(horizontal = 24.dp, vertical = padding),
    // The call screen is always laid out from left to right, but a reply is a sentence.
    TextStyle(color, size, lineHeight = 1.2.em, textAlign = TextAlign.Start, textDirection = TextDirection.Content),
)

@Composable
private fun Divider(color: Color) {
    val height = with(LocalDensity.current) { 2.toDp() }
    Spacer(Modifier.padding(horizontal = 24.dp).fillMaxWidth().height(height).background(color))
}
