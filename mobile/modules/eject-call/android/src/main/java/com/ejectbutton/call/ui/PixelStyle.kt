package com.ejectbutton.call.ui

import android.content.Context
import android.os.Build
import androidx.annotation.ColorRes
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.PI
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Google Phone layout, Material 3 Expressive. A white thumb slides left to decline and right to
 * answer. With [tap] there are two buttons instead; the real app offers both. Colours come from the
 * wallpaper palette of the phone, as in the real app.
 */
class PixelStyle(private val tap: Boolean) : CallStyle {
    override val id = if (tap) "pixelTap" else "pixel"

    override fun toString() = id

    override fun isDark(night: Boolean) = night

    @Composable
    override fun Incoming(ui: CallUi, actions: CallActions) {
        val colors = pixelColors()
        val onBackground = colors.over(ui.photo)
        var replying by remember { mutableStateOf(false) }
        CallLayout(
            background = callBackground(ui.photo, Modifier.background(colors.background)),
            dark = colors.dark,
            sheet = { insets -> PixelReplies(replying, ui, insets, colors.dark, { replying = false }, actions.decline) },
            caller = {
                CallText(
                    ui.strings.incomingCall,
                    onBackground.muted,
                    16.sp,
                    Modifier.optional(1).padding(top = if (twoPane) 0.dp else height * 0.12f, bottom = 12.dp),
                )
                Caller(ui, onBackground)
            },
            controls = {
                Row(
                    Modifier
                        .optional(3)
                        .padding(bottom = (height * 0.045f).coerceIn(16.dp, 40.dp))
                        .background(colors.chip, CircleShape)
                        .then(
                            if (ui.replies.isEmpty()) Modifier
                            else Modifier.callButton(ui.strings.sendMessage, CircleShape) { replying = true },
                        )
                        .padding(horizontal = 22.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(CallIcons.Message, contentDescription = null, Modifier.size(20.dp), tint = colors.text)
                    CallText(ui.strings.sendMessage, colors.text, 15.sp, weight = FontWeight.Medium)
                }
                val place = Modifier.padding(bottom = if (twoPane) 0.dp else height * 0.09f)
                if (tap) {
                    AnswerButtons(ui.strings, colors, onBackground.text, actions, place)
                } else {
                    AnswerSlider(
                        ui.strings,
                        colors,
                        actions,
                        place.padding(horizontal = 24.dp).widthIn(max = 360.dp),
                    )
                }
            },
        )
    }

    @Composable
    override fun InCall(ui: CallUi, actions: CallActions) {
        val state = remember { InCallState() }
        val colors = pixelColors()
        val onBackground = colors.over(ui.photo)
        val s = ui.strings
        CallLayout(
            background = callBackground(ui.photo, Modifier.background(colors.background))
                .pointerInput(Unit) { detectTapGestures { state.menuOpen = false } },
            dark = colors.dark,
            panel = {
                val shape = if (twoPane) RoundedCornerShape(topStart = 40.dp, bottomStart = 40.dp)
                else RoundedCornerShape(topStart = 40.dp, topEnd = 40.dp)
                Box(Modifier.fillMaxSize().background(colors.panel, shape))
            },
            caller = {
                Row(
                    Modifier.optional(1).padding(top = if (twoPane) 0.dp else height * 0.08f, bottom = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (state.onHold) {
                        Icon(CallIcons.Pause, contentDescription = null, Modifier.size(18.dp), tint = onBackground.muted)
                    }
                    CallText(rememberCallTime(ui.answeredAtElapsed ?: 0), onBackground.muted, 16.sp)
                }
                if (state.keypadOpen && state.digits.isNotEmpty()) {
                    CallerName(state.digits, onBackground.text, 36.sp, FontWeight.Normal)
                } else {
                    Caller(ui, onBackground, Modifier.alpha(if (state.onHold) 0.5f else 1f))
                }
            },
            controls = {
                if (state.keypadOpen) {
                    CallKeypad(
                        state,
                        colors.text,
                        colors.button,
                        Modifier.padding(horizontal = 24.dp).padding(top = 20.dp, bottom = 16.dp).widthIn(max = 360.dp),
                    )
                } else {
                    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 28.dp, bottom = 20.dp)) {
                        PanelButton(CallIcons.Keypad, s.keypad, false, colors) { state.toggleKeypad() }
                        PanelButton(CallIcons.MicOff, s.mute, state.muted, colors) { state.muted = !state.muted }
                        PanelButton(CallIcons.Speaker, s.speaker, state.speaker, colors) {
                            state.speaker = !state.speaker
                        }
                        PanelButton(CallIcons.More, s.more, state.menuOpen, colors) {
                            state.menuOpen = !state.menuOpen
                        }
                    }
                    CallMenu(state, s, if (colors.dark) colors.chip else colors.button, colors.text)
                }
                Box(
                    Modifier.fillMaxWidth().padding(bottom = (height * 0.045f).coerceIn(12.dp, 40.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        Modifier
                            .callButton(s.endCall, CircleShape, onClick = actions.end)
                            .background(colors.decline)
                            .size(176.dp, 68.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(CallIcons.CallEnd, null, Modifier.size(32.dp), tint = colors.onDecline)
                    }
                    if (state.keypadOpen) {
                        Box(
                            Modifier
                                .align(Alignment.CenterEnd)
                                .padding(end = 8.dp)
                                .callButton(s.keypad, CircleShape, selected = true) { state.toggleKeypad() }
                                .size(56.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(CallIcons.Hide, contentDescription = null, Modifier.size(28.dp), tint = colors.text)
                        }
                    }
                }
            },
        )
    }
}

@Composable
private fun Caller(ui: CallUi, colors: PixelColors, modifier: Modifier = Modifier) {
    CallerName(ui.callerName, colors.text, 40.sp, FontWeight.Normal, modifier)
    CallText(
        ui.callerLabel,
        colors.muted,
        16.sp,
        Modifier.optional(2).padding(top = 10.dp, start = 24.dp, end = 24.dp),
    )
}

/**
 * The action runs on release, past 65 % of the way or with a flick. A tap works too: on a label for
 * that action, on the thumb to answer, because failing to answer is worse than answering too easily.
 */
@Composable
private fun AnswerSlider(strings: CallStrings, colors: PixelColors, actions: CallActions, modifier: Modifier) {
    BoxWithConstraints(modifier.fillMaxWidth().height(96.dp).background(colors.panel, CircleShape)) {
        val travel = with(LocalDensity.current) { ((maxWidth - ThumbWidth) / 2 - 12.dp).toPx() }
        var offset by remember { mutableFloatStateOf(0f) }
        val dragState = rememberDraggableState { offset = (offset + it).coerceIn(-travel, travel) }
        val answering = (offset / travel).coerceIn(0f, 1f)
        val declining = (-offset / travel).coerceIn(0f, 1f)

        Box(
            Modifier.fillMaxSize().draggable(
                dragState,
                Orientation.Horizontal,
                onDragStopped = { velocity ->
                    val end = offset + velocity * 0.1f
                    when {
                        end >= travel * 0.65f -> actions.accept()
                        end <= -travel * 0.65f -> actions.decline()
                        // A new drag cancels this block.
                        else -> dragState.drag {
                            animate(offset, 0f, animationSpec = spring(0.8f, Spring.StiffnessMediumLow)) { value, _ ->
                                dragBy(value - offset)
                            }
                        }
                    }
                },
            ),
            contentAlignment = Alignment.Center,
        ) {
            Row {
                val declineColor = lerp(colors.text, colors.declineText, declining)
                val acceptColor = lerp(colors.text, colors.acceptText, answering)
                SliderLabel(strings.decline, declineColor, 1 - 3 * answering, actions.decline)
                Spacer(Modifier.width(ThumbWidth))
                SliderLabel(strings.accept, acceptColor, 1 - 3 * declining, actions.accept)
            }
            Box(
                Modifier
                    .offset { IntOffset(offset.roundToInt(), 0) }
                    .size(ThumbWidth, 72.dp)
                    .background(Color.White, CircleShape)
                    .pointerInput(actions) { detectTapGestures { actions.accept() } },
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    CallIcons.Call,
                    contentDescription = null,
                    // Turned by 135 degrees the handset is the hang-up symbol.
                    Modifier.size(32.dp).rotate(135 * declining + rememberWiggle()),
                    tint = lerp(Color(0xFF1E8E3E), Color(0xFFDC2C22), declining),
                )
            }
        }
    }
}

private val ThumbWidth = 96.dp

@Composable
private fun RowScope.SliderLabel(label: String, color: Color, alpha: Float, onClick: () -> Unit) {
    Box(
        Modifier.weight(1f).fillMaxHeight().callButton(label, CircleShape, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        CallText(
            label,
            color,
            17.sp,
            Modifier.padding(horizontal = 10.dp).alpha(alpha.coerceAtLeast(0f)).clearAndSetSemantics {},
            minSize = 11.sp,
            maxLines = 2,
            weight = FontWeight.Medium,
        )
    }
}

/** Two buttons with their labels below. */
@Composable
private fun AnswerButtons(
    strings: CallStrings,
    colors: PixelColors,
    labelColor: Color,
    actions: CallActions,
    modifier: Modifier,
) {
    Row(modifier.fillMaxWidth()) {
        AnswerButton(CallIcons.CallEnd, strings.decline, colors.decline, colors.onDecline, labelColor, actions.decline)
        AnswerButton(CallIcons.Call, strings.accept, colors.accept, colors.onAccept, labelColor, actions.accept)
    }
}

@Composable
private fun RowScope.AnswerButton(
    icon: ImageVector,
    label: String,
    color: Color,
    iconColor: Color,
    labelColor: Color,
    onClick: () -> Unit,
) {
    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier.callButton(label, CircleShape, onClick = onClick).background(color).size(86.dp, 72.dp),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, Modifier.size(32.dp).rotate(rememberWiggle()), tint = iconColor)
        }
        CallText(label, labelColor, 16.sp, Modifier.padding(top = 10.dp).clearAndSetSemantics {}, minSize = 11.sp)
    }
}

/** Degrees. The handset shakes once when the call comes in. */
@Composable
private fun rememberWiggle(): Float {
    if (!animationsEnabled()) return 0f
    val time = remember { Animatable(0f) }
    LaunchedEffect(Unit) { time.animateTo(1f, tween(1100, easing = LinearEasing)) }
    return 8 * (1 - time.value) * sin(time.value * 7 * 2 * PI).toFloat()
}

/** A pill that turns into a rounded rectangle when it is on. */
@Composable
private fun RowScope.PanelButton(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    colors: PixelColors,
    onClick: () -> Unit,
) {
    val corner by animateDpAsState(if (selected) 18.dp else 34.dp)
    Column(Modifier.weight(1f).padding(horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier
                .widthIn(max = 84.dp)
                .fillMaxWidth()
                .height(68.dp)
                .callButton(label, RoundedCornerShape(corner), selected, onClick)
                .background(if (selected) colors.selected else colors.button),
            contentAlignment = Alignment.Center,
        ) {
            val tint = if (selected) colors.onSelected else colors.text
            Icon(icon, contentDescription = null, Modifier.size(28.dp), tint = tint)
        }
        CallText(label, colors.text, 13.sp, Modifier.padding(top = 8.dp), minSize = 10.sp, maxLines = 2)
    }
}

private data class PixelColors(
    val dark: Boolean,
    val background: Color,
    val panel: Color,
    val chip: Color,
    val button: Color,
    val selected: Color,
    val onSelected: Color,
    val text: Color,
    val muted: Color,
    val decline: Color,
    val onDecline: Color,
    val declineText: Color,
    val accept: Color,
    val onAccept: Color,
    val acceptText: Color,
) {
    /** For texts right on the background, which can be a photo. */
    fun over(photo: ImageBitmap?) =
        if (photo == null) this else copy(text = Color.White, muted = Color.White.copy(alpha = 0.85f))
}

@Composable
private fun pixelColors(): PixelColors {
    val dark = isSystemInDarkTheme()
    val context = LocalContext.current
    return remember(dark, context) { if (dark) darkColors(context) else lightColors(context) }
}

/** The palette Android makes from the wallpaper, from Android 12. */
private fun Context.systemColor(@ColorRes id: Int, fallback: Long) =
    if (Build.VERSION.SDK_INT >= 31) Color(getColor(id)) else Color(fallback)

private fun darkColors(context: Context): PixelColors {
    val tone10 = context.systemColor(android.R.color.system_accent1_900, 0xFF001A41)
    val tone20 = context.systemColor(android.R.color.system_accent1_800, 0xFF002E69)
    val tone90 = context.systemColor(android.R.color.system_accent1_100, 0xFFD8E3FF)
    val text = context.systemColor(android.R.color.system_neutral1_100, 0xFFE3E2E6)
    val red = Color(0xFFEF665C)
    val green = Color(0xFF5BBA76)
    return PixelColors(
        dark = true,
        background = Color.Black.copy(alpha = 0.2f).compositeOver(tone10),
        panel = tone10,
        chip = lerp(tone10, tone20, 0.5f),
        button = Color.Black.copy(alpha = 0.6f).compositeOver(tone10),
        selected = tone90,
        onSelected = tone10,
        text = text,
        muted = text.copy(alpha = 0.8f),
        decline = red,
        onDecline = Color(0xFF2B0503),
        declineText = red,
        accept = green,
        onAccept = Color(0xFF00210C),
        acceptText = green,
    )
}

private fun lightColors(context: Context): PixelColors {
    val background = context.systemColor(android.R.color.system_neutral1_50, 0xFFF1F0F7)
    val panel = context.systemColor(android.R.color.system_neutral1_100, 0xFFE3E2E9)
    val text = context.systemColor(android.R.color.system_neutral1_900, 0xFF1A1B20)
    val red = Color(0xFFDC2C22)
    return PixelColors(
        dark = false,
        background = background,
        panel = panel,
        chip = panel,
        button = context.systemColor(android.R.color.system_neutral1_10, 0xFFFDFBFF),
        selected = text,
        onSelected = background,
        text = text,
        muted = text.copy(alpha = 0.75f),
        decline = red,
        onDecline = Color.White,
        declineText = Color(0xFFB3261E),
        accept = Color(0xFF1E8E3E),
        onAccept = Color.White,
        acceptText = Color(0xFF146C2E),
    )
}
