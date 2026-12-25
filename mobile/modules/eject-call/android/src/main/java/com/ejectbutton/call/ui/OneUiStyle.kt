package com.ejectbutton.call.ui

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import androidx.compose.ui.unit.sp

/**
 * One UI layout. Accept is left, decline is right. Both react to a tap or to a drag in any
 * direction. Positions and timing were measured in screen recordings of One UI 9.
 */
object OneUiStyle : CallStyle {
    override val id = "oneui"
    override val manufacturers = setOf("samsung")

    @Composable
    override fun Incoming(ui: CallUi, actions: CallActions) {
        var dragged by remember { mutableStateOf<String?>(null) }
        val others by animateFloatAsState(if (dragged == null) 1f else 0.25f, tween(160))
        val pulse = if (animationsEnabled()) {
            rememberInfiniteTransition()
                .animateFloat(0f, 1f, infiniteRepeatable(tween(PulseMillis, easing = LinearEasing)))
        } else {
            null
        }

        CallLayout(
            background = IncomingBackground,
            dark = true,
            caller = {
                Status(ui.strings.incomingCall, topGap = if (twoPane) 0.dp else height * 0.045f)
                Name(ui)
                Number(ui)
            },
            controls = {
                Row(
                    Modifier
                        .optional(4)
                        .padding(bottom = (height * 0.045f).coerceIn(16.dp, 44.dp))
                        .alpha(others)
                        // On a real phone this answers the call too, with text instead of voice.
                        .callButton(ui.strings.callAssist, CircleShape, onClick = actions.accept)
                        .background(Color(0x8C1E1E28))
                        .padding(horizontal = 18.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.spacedBy(7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(CallIcons.Sparkle, contentDescription = null, Modifier.size(16.dp), tint = Color.White)
                    CallText(ui.strings.callAssist, Color.White, 14.sp, weight = FontWeight.Medium)
                }
                Row(
                    Modifier
                        .fillMaxWidth()
                        .padding(horizontal = width * 0.219f - ButtonSize / 2)
                        .padding(bottom = (height * 0.05f).coerceIn(12.dp, 44.dp)),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    val reach = min(width * 0.42f, 150.dp)
                    for (button in listOf(
                        IncomingButton(CallIcons.Call, ui.strings.accept, Green, actions.accept),
                        IncomingButton(CallIcons.CallEnd, ui.strings.decline, Red, actions.decline),
                    )) {
                        DragButton(
                            button,
                            reach,
                            pulse.takeIf { dragged == null },
                            Modifier.alpha(if (dragged == button.label) 1f else others),
                            onActive = { dragged = if (it) button.label else null },
                        )
                    }
                }
                Column(
                    Modifier.optional(5).fillMaxWidth().alpha(others),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(Modifier.size(width * 0.36f, 2.dp).background(Color.White.copy(alpha = 0.6f), CircleShape))
                    CallText(
                        ui.strings.sendMessage,
                        Color.White.copy(alpha = 0.9f),
                        14.sp,
                        Modifier.padding(top = 10.dp, bottom = 2.dp),
                        weight = FontWeight.Medium,
                    )
                }
            },
        )
    }

    @Composable
    override fun InCall(ui: CallUi, actions: CallActions) {
        val state = remember { InCallState() }
        val s = ui.strings
        CallLayout(
            background = InCallBackground.pointerInput(Unit) { detectTapGestures { state.menuOpen = false } },
            dark = true,
            caller = {
                Status(
                    rememberCallTime(ui.answeredAtElapsed ?: 0),
                    topGap = if (twoPane) 0.dp else height * 0.045f,
                    icon = if (state.onHold) CallIcons.Pause else CallIcons.Call,
                )
                if (state.keypadOpen && state.digits.isNotEmpty()) {
                    CallerName(state.digits, Color.White, 34.sp, FontWeight.Normal)
                } else {
                    Name(ui, Modifier.alpha(if (state.onHold) 0.5f else 1f))
                    Number(ui)
                }
            },
            controls = {
                val side = width * 0.075f
                val rowGap = (height * 0.036f).coerceIn(10.dp, 36.dp)
                if (state.keypadOpen) {
                    Column(
                        Modifier
                            .padding(horizontal = side)
                            .padding(top = 8.dp, bottom = rowGap)
                            .background(Color.White.copy(alpha = 0.1f), RoundedCornerShape(28.dp))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        CallKeypad(state, Color.White, Color.Transparent, Modifier.weight(1f, fill = false))
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
                            KeypadAction(CallIcons.Speaker, s.speaker, state.speaker) { state.speaker = !state.speaker }
                            KeypadAction(CallIcons.Hide, s.keypad, true) { state.keypadOpen = false }
                            KeypadAction(CallIcons.MicOff, s.mute, state.muted) { state.muted = !state.muted }
                        }
                    }
                } else {
                    Row(Modifier.optional(5).fillMaxWidth().padding(horizontal = side).padding(bottom = 12.dp)) {
                        Spacer(Modifier.weight(2f))
                        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                            Box(
                                Modifier
                                    .callButton(s.callAssist, CircleShape, state.assist) {
                                        state.assist = !state.assist
                                    }
                                    .background(Color(0xB332283C))
                                    .size(48.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                TileIcon(CallIcons.Sparkle, state.assist, 22.dp)
                            }
                        }
                    }
                    Row(Modifier.optional(3).fillMaxWidth().padding(horizontal = side).padding(bottom = rowGap)) {
                        val recordingSince = state.recordingSince
                        Tile(
                            CallIcons.Cassette,
                            s.record,
                            recordingSince != null,
                            caption = if (recordingSince == null) s.record else rememberCallTime(recordingSince),
                        ) { state.toggleRecording() }
                        Tile(CallIcons.MicOff, s.mute, state.muted) { state.muted = !state.muted }
                        Tile(CallIcons.Bluetooth, ui.bluetoothName ?: s.bluetooth, state.bluetooth) {
                            state.bluetooth = !state.bluetooth
                        }
                    }
                    Row(Modifier.optional(4).fillMaxWidth().padding(horizontal = side).padding(bottom = rowGap)) {
                        Tile(CallIcons.Speaker, s.speaker, state.speaker) { state.speaker = !state.speaker }
                        Tile(CallIcons.Keypad, s.keypad, false) { state.keypadOpen = true }
                        Tile(CallIcons.More, s.more, state.menuOpen) { state.menuOpen = !state.menuOpen }
                    }
                    CallMenu(state, s, Color(0xFF34303F), Color.White)
                }
                Box(
                    Modifier
                        .padding(bottom = (height * 0.06f).coerceIn(12.dp, 52.dp))
                        .callButton(s.endCall, CircleShape, onClick = actions.end)
                        .background(Red)
                        .size(ButtonSize),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(CallIcons.CallEnd, contentDescription = null, Modifier.size(32.dp), tint = Color.White)
                }
            },
        )
    }
}

private const val PulseMillis = 2000
private val ButtonSize = 72.dp
private val Green = Color(0xFF12A564)
private val Red = Color(0xFFD63C34)
private val SelectedGreen = Color(0xFF3DD68C)

@Composable
private fun Status(text: String, topGap: Dp, icon: ImageVector? = null) {
    Row(
        Modifier.optional(1).padding(top = topGap, bottom = 12.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) Icon(icon, contentDescription = null, Modifier.size(18.dp), tint = Color.White)
        CallText(text, Color.White.copy(alpha = 0.85f), 16.sp)
    }
}

@Composable
private fun CallArea.Name(ui: CallUi, modifier: Modifier = Modifier) {
    val gap = if (twoPane) 0.dp else (height * 0.03f).coerceAtMost(28.dp)
    CallerName(ui.callerName, Color.White, 40.sp, FontWeight.Bold, modifier.padding(top = gap))
}

@Composable
private fun Number(ui: CallUi) {
    CallText(
        ui.callerLabel,
        Color.White.copy(alpha = 0.75f),
        15.sp,
        Modifier.optional(2).padding(top = 8.dp, start = 24.dp, end = 24.dp),
    )
}

private class IncomingButton(val icon: ImageVector, val label: String, val color: Color, val action: () -> Unit)

/**
 * The button stays in place. While it is held a light disc of radius [reach] opens, a dark disc
 * follows the distance of the finger, and the action runs when both have the same size.
 */
@Composable
private fun DragButton(
    button: IncomingButton,
    reach: Dp,
    pulse: State<Float>?,
    modifier: Modifier,
    onActive: (Boolean) -> Unit,
) {
    var distance by remember { mutableStateOf(0f) }
    var dragging by remember { mutableStateOf(false) }
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val light by animateFloatAsState(if (dragging || pressed) 1f else 0f, tween(160, easing = FastOutSlowInEasing))
    val dark by animateFloatAsState(distance, if (dragging) snap() else tween(200))

    Box(
        modifier
            .size(ButtonSize)
            // A layer of its own, so the pulse does not redraw the whole screen.
            .graphicsLayer()
            .drawBehind {
                val radius = size.width / 2
                val end = reach.toPx()
                if (pulse != null) {
                    // Grows for 0.8 s, fades until 1.75 s, then rests.
                    val grow = 1 - (1 - (pulse.value / 0.4f).coerceAtMost(1f)).let { it * it }
                    val fade = ((pulse.value - 0.4f) / 0.475f).coerceIn(0f, 1f)
                    drawCircle(Color.White.copy(alpha = 0.27f * (1 - fade)), radius * (1 + 0.35f * grow + 0.1f * fade))
                }
                drawCircle(Color.White.copy(alpha = 0.22f * light), radius + (end - radius) * light)
                if (dark > radius) drawCircle(Color.Black.copy(alpha = 0.35f), dark.coerceAtMost(end))
            },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            Modifier
                .size(ButtonSize)
                .clip(CircleShape)
                .background(button.color)
                .clickable(interaction, indication = null, role = Role.Button, onClick = button.action)
                .semantics { contentDescription = button.label }
                .pointerInput(button.action, reach) {
                    var travel = Offset.Zero
                    fun stop() {
                        dragging = false
                        distance = 0f
                        onActive(false)
                    }
                    detectDragGestures(
                        onDragStart = {
                            travel = Offset.Zero
                            dragging = true
                            onActive(true)
                        },
                        onDragEnd = ::stop,
                        onDragCancel = ::stop,
                    ) { change, delta ->
                        change.consume()
                        if (!dragging) return@detectDragGestures
                        travel += delta
                        distance = travel.getDistance()
                        if (distance >= reach.toPx()) {
                            stop()
                            button.action()
                        }
                    }
                },
            contentAlignment = Alignment.Center,
        ) {
            Icon(button.icon, contentDescription = null, Modifier.size(34.dp), tint = Color.White)
        }
    }
}

@Composable
private fun RowScope.Tile(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    caption: String = label,
    onClick: () -> Unit,
) {
    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier
                .callButton(label, RoundedCornerShape(22.dp), selected, onClick)
                .background(if (selected) Color(0xFF1C1C22) else Color(0x8C4A4459))
                .size(64.dp),
            contentAlignment = Alignment.Center,
        ) {
            TileIcon(icon, selected, 28.dp)
        }
        CallText(
            caption,
            Color.White.copy(alpha = 0.92f),
            13.sp,
            Modifier.padding(top = 8.dp, start = 2.dp, end = 2.dp),
            minSize = 10.sp,
            maxLines = 2,
        )
    }
}

@Composable
private fun TileIcon(icon: ImageVector, selected: Boolean, size: Dp) {
    Icon(icon, contentDescription = null, Modifier.size(size), tint = if (selected) SelectedGreen else Color.White)
}

@Composable
private fun KeypadAction(icon: ImageVector, label: String, selected: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.callButton(label, CircleShape, selected, onClick).size(48.dp),
        contentAlignment = Alignment.Center,
    ) {
        TileIcon(icon, selected, 26.dp)
    }
}

/** A soft light. [x], [y] are fractions of the window, [radius] is a fraction of its shorter side. */
private class Blob(val color: Long, val alpha: Float, val x: Float, val y: Float, val radius: Float)

private fun backdrop(stops: Array<Pair<Float, Color>>, blobs: List<Blob>) = Modifier.drawWithCache {
    val base = Brush.verticalGradient(*stops)
    val lights = blobs.map { blob ->
        Brush.radialGradient(
            listOf(Color(blob.color).copy(alpha = blob.alpha), Color.Transparent),
            Offset(size.width * blob.x, size.height * blob.y),
            size.width * blob.radius,
        )
    }
    onDrawBehind {
        drawRect(base)
        lights.forEach { drawRect(it) }
    }
}

private val IncomingBackground = backdrop(
    arrayOf(
        0f to Color(0xFF0F0A1A),
        0.2f to Color(0xFF1A1528),
        0.4f to Color(0xFF2B2140),
        0.6f to Color(0xFF3D2B4A),
        0.8f to Color(0xFF5A4352),
        1f to Color(0xFF8A7A6A),
    ),
    listOf(
        Blob(0xFF5A6EB4, 0.55f, -0.05f, 0.05f, 0.55f),
        Blob(0xFFD2826E, 0.50f, 1.05f, 0.55f, 0.55f),
        Blob(0xFFDCC88C, 0.45f, 0.95f, 1.05f, 0.50f),
        Blob(0xFF968CB4, 0.40f, -0.05f, 1.05f, 0.55f),
    ),
)

private val InCallBackground = backdrop(
    arrayOf(
        0f to Color(0xFF020204),
        0.3f to Color(0xFF08081A),
        0.55f to Color(0xFF221A34),
        0.75f to Color(0xFF3F2B46),
        0.9f to Color(0xFF6B4452),
        1f to Color(0xFFA27063),
    ),
    listOf(
        Blob(0xFF5A6EB4, 0.35f, -0.10f, 0.42f, 0.70f),
        Blob(0xFFD28866, 0.55f, 1.10f, 0.78f, 0.85f),
        Blob(0xFFE9B886, 0.45f, 0.95f, 1.05f, 0.70f),
        Blob(0xFF6E5A8A, 0.45f, -0.10f, 1.05f, 0.80f),
    ),
)
