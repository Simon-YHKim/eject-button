package com.ejectbutton.call.ui

import android.os.Build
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
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.wrapContentWidth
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.toRect
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import androidx.compose.ui.unit.sp

/**
 * Samsung changed its call screens with these versions. The app may not read the version of One UI,
 * but each one belongs to an Android version.
 *
 * @property nameGap space above the name, as a part of the height.
 */
enum class OneUi(val nameGap: Float) {
    /** One UI 7 and 8.0: all controls of a call are on one card. */
    CARD(nameGap = 0.06f),

    /** One UI 8.5: each control has its own tile. */
    TILES(nameGap = 0.065f),

    /** One UI 9: the name moved up, and the keypad became smaller. */
    TILES_HIGH(nameGap = 0.03f),
    ;

    companion object {
        /** [minor] is 1 for the second Android 16. */
        fun of(sdk: Int, minor: Int): OneUi = when {
            sdk >= 37 -> TILES_HIGH
            sdk == 36 && minor >= 1 -> TILES
            else -> CARD
        }

        fun ofThisPhone(): OneUi {
            val sdk = Build.VERSION.SDK_INT
            return of(sdk, if (sdk >= 36) Build.getMinorSdkVersion(Build.VERSION.SDK_INT_FULL) else 0)
        }
    }
}

/**
 * One UI layout. Accept is left, decline is right. Both react to a tap or to a drag in any
 * direction. Positions and timing were measured in screen recordings of One UI 7 to 9.
 */
class OneUiStyle(val version: OneUi) : CallStyle {
    override val id = "oneui"

    override fun toString() = "$id $version"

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
            background = callBackground(ui.photo, IncomingBackground),
            dark = true,
            caller = {
                Status(ui.strings.incomingCall)
                Name(ui, version)
                Number(ui)
            },
            controls = {
                AssistPill(
                    ui.strings,
                    Modifier
                        .optional(4)
                        .padding(bottom = (height * 0.045f).coerceIn(16.dp, 44.dp))
                        .alpha(others),
                    // On a real phone this answers the call too, with text instead of voice.
                    onClick = actions.accept,
                )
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
        val hasCard = version == OneUi.CARD
        CallLayout(
            background = callBackground(ui.photo, InCallBackground, blurred = true)
                .pointerInput(Unit) { detectTapGestures { state.menuOpen = false } },
            dark = true,
            panel = { insets ->
                if (hasCard && !state.keypadOpen) {
                    Box(
                        Modifier
                            .fillMaxSize()
                            .padding(insets)
                            .padding(bottom = if (twoPane) 0.dp else height * 0.025f)
                            .wrapContentWidth()
                            .width(width * (1 - 2 * SideMargin))
                            .background(CardColor, RoundedCornerShape(28.dp)),
                    )
                }
            },
            caller = {
                Status(
                    rememberCallTime(ui.answeredAtElapsed ?: 0),
                    icon = if (state.onHold) CallIcons.Pause else CallIcons.Call,
                ) {
                    if (hasCard) MoreButton(s, state)
                }
                if (hasCard) CallMenu(state, s, MenuColor, Color.White, atTop = true)
                if (state.keypadOpen && state.digits.isNotEmpty()) {
                    CallerName(state.digits, Color.White, 34.sp, FontWeight.Normal)
                } else {
                    Name(ui, version, Modifier.alpha(if (state.onHold) 0.5f else 1f))
                    Number(ui)
                }
            },
            controls = {
                val side = width * SideMargin
                val rowGap = (height * 0.036f).coerceIn(10.dp, 36.dp)
                val toggleSpeaker = { state.speaker = !state.speaker }
                val toggleMute = { state.muted = !state.muted }
                if (state.keypadOpen) {
                    // In a low window the typed digits need the space.
                    val isHigh = height > 660.dp
                    val actionsBelow = version == OneUi.TILES_HIGH && isHigh
                    Column(
                        Modifier
                            .padding(horizontal = side)
                            .padding(top = 8.dp, bottom = if (actionsBelow) 16.dp else rowGap)
                            .background(CardColor, RoundedCornerShape(28.dp))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        CallKeypad(
                            state,
                            Color.White,
                            Color.Transparent,
                            Modifier.weight(1f, fill = false),
                            keyHeight = if (isHigh) 68.dp else 56.dp,
                        )
                        if (!actionsBelow) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
                                KeypadAction(CallIcons.Speaker, s.speaker, state.speaker, toggleSpeaker)
                                KeypadAction(CallIcons.Hide, s.keypad, true, state::toggleKeypad)
                                KeypadAction(CallIcons.MicOff, s.mute, state.muted, toggleMute)
                            }
                        }
                    }
                    if (actionsBelow) {
                        Row(Modifier.fillMaxWidth().padding(horizontal = side).padding(bottom = rowGap)) {
                            Tile(CallIcons.Speaker, s.speaker, state.speaker, caption = null, onClick = toggleSpeaker)
                            Tile(CallIcons.Hide, s.keypad, true, caption = null, onClick = state::toggleKeypad)
                            Tile(CallIcons.MicOff, s.mute, state.muted, caption = null, onClick = toggleMute)
                        }
                    }
                } else {
                    val toggleAssist = { state.assist = !state.assist }
                    if (!hasCard) {
                        AssistCircle(s, state.assist, Modifier.optional(5).padding(horizontal = side), toggleAssist)
                    } else if (height > 640.dp * LocalDensity.current.fontScale) {
                        // Has no height of its own, because the card starts right below it.
                        val above = Modifier.height(0.dp).wrapContentHeight(Alignment.Bottom, unbounded = true)
                        AssistPill(s, above.padding(bottom = 16.dp), state.assist, toggleAssist)
                    }
                    val row = Modifier.fillMaxWidth().padding(horizontal = side).padding(bottom = rowGap)
                    Row(Modifier.optional(3).padding(top = if (hasCard) 12.dp else 0.dp).then(row)) {
                        val recordingSince = state.recordingSince
                        Tile(
                            CallIcons.Cassette,
                            s.record,
                            recordingSince != null,
                            caption = if (recordingSince == null) s.record else rememberCallTime(recordingSince),
                            filled = !hasCard,
                            onClick = state::toggleRecording,
                        )
                        if (hasCard) {
                            Tile(CallIcons.Pause, s.hold, state.onHold, filled = false) { state.onHold = !state.onHold }
                        } else {
                            Tile(CallIcons.MicOff, s.mute, state.muted, onClick = toggleMute)
                        }
                        Tile(CallIcons.Bluetooth, ui.bluetoothName ?: s.bluetooth, state.bluetooth, filled = !hasCard) {
                            state.bluetooth = !state.bluetooth
                        }
                    }
                    Row(Modifier.optional(4).then(row)) {
                        Tile(CallIcons.Speaker, s.speaker, state.speaker, filled = !hasCard, onClick = toggleSpeaker)
                        if (hasCard) {
                            Tile(CallIcons.MicOff, s.mute, state.muted, filled = false, onClick = toggleMute)
                        }
                        Tile(CallIcons.Keypad, s.keypad, false, filled = !hasCard) { state.toggleKeypad() }
                        if (!hasCard) {
                            Tile(CallIcons.More, s.more, state.menuOpen) { state.menuOpen = !state.menuOpen }
                        }
                    }
                    if (!hasCard) CallMenu(state, s, MenuColor, Color.White)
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
private val CardColor = Color.White.copy(alpha = 0.1f)
private val MenuColor = Color(0xFF34303F)

/** On each side of the controls, as a part of the width. */
private const val SideMargin = 0.075f

@Composable
private fun CallArea.Status(text: String, icon: ImageVector? = null, button: @Composable BoxScope.() -> Unit = {}) {
    Box(
        Modifier
            .optional(1)
            .padding(top = if (twoPane) 0.dp else (height * 0.045f - 14.dp).coerceAtLeast(0.dp))
            .fillMaxWidth()
            .height(48.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (icon != null) Icon(icon, contentDescription = null, Modifier.size(18.dp), tint = Color.White)
            CallText(text, Color.White.copy(alpha = 0.85f), 16.sp)
        }
        Box(Modifier.align(Alignment.CenterEnd).padding(end = width * 0.13f - 24.dp), content = button)
    }
}

/** Three dots at the end of the status line. */
@Composable
private fun MoreButton(strings: CallStrings, state: InCallState) {
    Box(
        Modifier
            .callButton(strings.more, CircleShape, state.menuOpen) { state.menuOpen = !state.menuOpen }
            .size(48.dp),
        contentAlignment = Alignment.Center,
    ) {
        Icon(CallIcons.More, contentDescription = null, Modifier.size(24.dp).rotate(90f), tint = Color.White)
    }
}

@Composable
private fun CallArea.Name(ui: CallUi, version: OneUi, modifier: Modifier = Modifier) {
    val gap = if (twoPane) 0.dp else (height * version.nameGap).coerceAtMost(56.dp)
    CallerName(ui.callerName, Color.White, 40.sp, FontWeight.Bold, modifier.padding(top = gap))
}

@Composable
private fun Number(ui: CallUi) {
    CallText(
        ui.callerLabel,
        Color.White.copy(alpha = 0.85f),
        15.sp,
        Modifier.optional(2).padding(top = 8.dp, start = 24.dp, end = 24.dp),
    )
}

@Composable
private fun AssistPill(strings: CallStrings, modifier: Modifier, selected: Boolean? = null, onClick: () -> Unit) {
    Row(
        modifier
            .callButton(strings.callAssist, CircleShape, selected, onClick)
            .background(Color(0x8C1E1E28))
            .padding(horizontal = 18.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        TileIcon(CallIcons.Sparkle, selected == true, 16.dp)
        CallText(strings.callAssist, Color.White, 14.sp, weight = FontWeight.Medium)
    }
}

/** Above the third column of tiles. */
@Composable
private fun AssistCircle(strings: CallStrings, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Row(modifier.fillMaxWidth().padding(bottom = 12.dp)) {
        Spacer(Modifier.weight(2f))
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            Box(
                Modifier
                    .callButton(strings.callAssist, CircleShape, selected, onClick)
                    .background(Color(0xB332283C))
                    .size(48.dp),
                contentAlignment = Alignment.Center,
            ) {
                TileIcon(CallIcons.Sparkle, selected, 22.dp)
            }
        }
    }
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

/** Without a [caption] only screen readers get the [label]. On the card the controls are not [filled]. */
@Composable
private fun RowScope.Tile(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    caption: String? = label,
    filled: Boolean = true,
    onClick: () -> Unit,
) {
    val isDark = isSystemInDarkTheme()
    val fill = when {
        !filled -> Color.Transparent
        isDark -> if (selected) Color(0xFF1C1C22) else Color(0x8C4A4459)
        else -> if (selected) Color.White else Color.White.copy(alpha = 0.25f)
    }
    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier
                .callButton(label, RoundedCornerShape(22.dp), selected, onClick)
                .background(fill)
                .size(64.dp),
            contentAlignment = Alignment.Center,
        ) {
            TileIcon(icon, selected, 28.dp, if (filled && !isDark) Green else SelectedGreen)
        }
        if (caption != null) {
            CallText(
                caption,
                Color.White.copy(alpha = 0.92f),
                13.sp,
                Modifier.padding(top = if (filled) 8.dp else 0.dp, start = 2.dp, end = 2.dp),
                minSize = 10.sp,
                maxLines = 2,
            )
        }
    }
}

@Composable
private fun TileIcon(icon: ImageVector, selected: Boolean, size: Dp, selectedColor: Color = SelectedGreen) {
    Icon(icon, contentDescription = null, Modifier.size(size), tint = if (selected) selectedColor else Color.White)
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

private fun gradient(vararg stops: Pair<Float, Long>) =
    Brush.verticalGradient(*stops.map { (at, color) -> at to Color(color) }.toTypedArray())

private val Cold = gradient(
    0f to 0xFF0A0912, 0.1f to 0xFF0D0C13, 0.25f to 0xFF1B1322, 0.4f to 0xFF312E51,
    0.5f to 0xFF444776, 0.62f to 0xFF626584, 0.8f to 0xFF7C7B8D, 1f to 0xFF7B8194,
)
private val Warm = gradient(
    0f to 0xFF0C041B, 0.1f to 0xFF170A23, 0.25f to 0xFF39152C, 0.4f to 0xFF6D3538,
    0.5f to 0xFF895848, 0.62f to 0xFF927D66, 0.8f to 0xFF998879, 1f to 0xFF94868F,
)
private val ToTheRight = Brush.horizontalGradient(
    // The slow start hides where the second gradient begins.
    0.34f to Color.Transparent,
    0.5f to Color.Black.copy(alpha = 0.14f),
    0.7f to Color.Black.copy(alpha = 0.5f),
    1f to Color.Black,
)

/** Dark at the top, blue on the left and brown on the right, without a picture of the phone maker. */
private fun backdrop(shade: Float) = Modifier.drawBehind {
    drawRect(Cold)
    drawContext.canvas.saveLayer(size.toRect(), Paint())
    drawRect(Warm)
    drawRect(ToTheRight, blendMode = BlendMode.DstIn)
    drawContext.canvas.restore()
    drawRect(Color.Black, alpha = shade)
}

private val IncomingBackground = backdrop(shade = 0f)
private val InCallBackground = backdrop(shade = 0.2f)
