package com.ejectbutton.call.ui

import android.os.Build
import android.view.WindowInsets
import android.view.WindowInsetsController
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The Galaxy screen of One UI 9. Every size and colour was measured on a Galaxy S26 Ultra. */
object OneUi9Style : CallStyle {
    override val id = "oneui"

    override fun toString() = "$id 9"

    @Composable
    override fun Incoming(ui: CallUi, actions: CallActions) {
        var dragged by remember { mutableStateOf<String?>(null) }
        var replying by remember { mutableStateOf(false) }
        val others = alphaBeside(dragged)
        HideNavigationBar()
        // Only this text gets smaller with the text size of the phone.
        val messageSize = 14.sp * LocalDensity.current.fontScale.coerceAtMost(1f)
        TextNeverSmall {
            CallLayout(
                background = callBackground(ui.photo, IncomingBackground),
                dark = true,
                sheet = { insets ->
                    OneUiReplies(replying, ui, insets, { replying = false }, actions.decline) {
                        MessageHandle(ui, messageSize, it)
                    }
                },
                caller = {
                    Status(ui.strings.incomingCall, 16.sp, Modifier.padding(top = fit(9.dp)))
                    CallerName(ui.callerName, Color.White, 40.sp, FontWeight.Bold, Modifier.padding(top = fit(13.dp)))
                    Number(ui)
                },
                controls = {
                    AssistPill(
                        ui.strings,
                        Modifier.optional(4).padding(bottom = fit(40.dp)).alpha(others),
                        // On a real phone this answers the call too, with text instead of voice.
                        onClick = actions.accept,
                    )
                    AnswerButtons(
                        ui.strings,
                        actions,
                        dragged,
                        Modifier.padding(bottom = fit(48.dp)),
                        ButtonSize,
                        HandsetSize,
                        onDrag = { dragged = it },
                    )
                    MessageHandle(
                        ui,
                        messageSize,
                        Modifier
                            .optional(5)
                            .alpha(if (replying) 0f else others)
                            .repliesHandle(ui, isOpen = false) { replying = true },
                    )
                },
            )
        }
    }

    @Composable
    override fun InCall(ui: CallUi, actions: CallActions) {
        val state = remember { InCallState() }
        val s = ui.strings
        TextNeverSmall {
            CallLayout(
                background = callBackground(ui.photo, InCallBackground, blurred = true)
                    .pointerInput(Unit) { detectTapGestures { state.menuOpen = false } },
                dark = true,
                caller = {
                    val icon = if (state.onHold) CallIcons.Pause else CallIcons.Handset
                    Status(rememberCallTime(ui.answeredAtElapsed ?: 0), 18.sp, icon = icon)
                    val below = Modifier.padding(top = fit(22.dp))
                    if (state.keypadOpen) {
                        CallerName(state.digits, Color.White, 34.sp, FontWeight.Normal, below)
                    } else {
                        val alpha = if (state.onHold) 0.5f else 1f
                        CallerName(ui.callerName, Color.White, 40.sp, FontWeight.Bold, below.alpha(alpha))
                        Number(ui)
                    }
                },
                controls = {
                    val row = Modifier.fillMaxWidth().padding(horizontal = width * SideMargin)
                    val speaker = Tile(CallIcons.SpeakerLine, s.speaker, state.speaker) { state.speaker = !state.speaker }
                    val mute = Tile(CallIcons.MicOffLine, s.mute, state.muted) { state.muted = !state.muted }
                    if (state.keypadOpen) {
                        Keypad(state, row.padding(bottom = 12.dp))
                        // The keypad can only be closed here, so this row has to stay.
                        Tiles(
                            row,
                            speaker,
                            Tile(CallIcons.KeypadDots, s.keypad, true, s.hide, onClick = state::toggleKeypad),
                            mute,
                        )
                    } else {
                        AssistCircle(s, state.assist, row.optional(5).padding(bottom = fit(31.dp))) {
                            state.assist = !state.assist
                        }
                        val recordingSince = state.recordingSince
                        Tiles(
                            row.optional(3),
                            Tile(
                                CallIcons.CassetteLine,
                                s.record,
                                recordingSince != null,
                                if (recordingSince == null) s.record else rememberCallTime(recordingSince),
                                onClick = state::toggleRecording,
                            ),
                            mute,
                            Tile(CallIcons.BluetoothLine, ui.bluetoothName ?: s.bluetooth, state.bluetooth) {
                                state.bluetooth = !state.bluetooth
                            },
                        )
                        Tiles(
                            row.optional(4),
                            speaker,
                            Tile(CallIcons.KeypadDots, s.keypad, false, onClick = state::toggleKeypad),
                            Tile(CallIcons.MoreDots, s.more, state.menuOpen) { state.menuOpen = !state.menuOpen },
                        )
                    }
                    CallMenu(state, s, MenuColor, Color.White)
                    Box(
                        Modifier
                            .padding(top = fit(5.dp), bottom = fit(38.dp))
                            .callButton(s.endCall, CircleShape, onClick = actions.end)
                            .background(Red)
                            .size(ButtonSize),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(CallIcons.HandsetDown, contentDescription = null, Modifier.size(HandsetSize), tint = Color.White)
                    }
                },
            )
        }
    }
}

private val ButtonSize = 68.dp
private val HandsetSize = 40.dp

/** On each side of the tiles, as a part of the width. */
private const val SideMargin = 0.1287f

/** A distance measured on the phone, less in a lower window. */
private fun CallArea.fit(distance: Dp) = distance * (height / 800.dp).coerceIn(0.3f, 1f)

/**
 * Hides the navigation bar while our call rings, as the real screen of a Galaxy does. Other phones would
 * then cover the call with a panel that explains the full screen.
 */
@Composable
private fun HideNavigationBar() {
    if (LocalCallPreview.current || !Build.MANUFACTURER.equals("samsung", ignoreCase = true)) return
    val view = LocalView.current
    DisposableEffect(view) {
        val bars = view.windowInsetsController
        bars?.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        bars?.hide(WindowInsets.Type.navigationBars())
        onDispose { bars?.show(WindowInsets.Type.navigationBars()) }
    }
}

/** The text follows the text size of the phone, but only upwards. */
@Composable
private fun TextNeverSmall(content: @Composable () -> Unit) {
    val density = LocalDensity.current
    val atLeastNormal = if (density.fontScale < 1) Density(density.density) else density
    CompositionLocalProvider(LocalDensity provides atLeastNormal, content = content)
}

@Composable
private fun Status(text: String, size: TextUnit, modifier: Modifier = Modifier, icon: ImageVector? = null) {
    Row(
        modifier.optional(1).height(44.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) Icon(icon, contentDescription = null, Modifier.size(19.dp), tint = Color.White)
        CallText(text, Color.White, size)
    }
}

@Composable
private fun Number(ui: CallUi) =
    CallText(ui.callerLabel, Color.White, 16.sp, Modifier.optional(2).padding(horizontal = 24.dp))

@Composable
private fun AssistPill(strings: CallStrings, modifier: Modifier, onClick: () -> Unit) {
    Row(
        modifier
            .callButton(strings.callAssist, CircleShape, onClick = onClick)
            .background(Color.Black.copy(alpha = 0.22f))
            .heightIn(min = 40.dp)
            .padding(horizontal = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(CallIcons.Stars, contentDescription = null, Modifier.size(20.dp), tint = Color.White)
        CallText(strings.callAssist, Color.White, 16.sp, weight = FontWeight.SemiBold)
    }
}

@Composable
private fun MessageHandle(ui: CallUi, size: TextUnit, modifier: Modifier) {
    Column(modifier.padding(bottom = 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(66.dp, 3.dp).background(Color.White, CircleShape))
        CallText(
            ui.strings.sendMessage,
            Color.White,
            size,
            Modifier.padding(top = 12.dp),
            weight = FontWeight.SemiBold,
        )
    }
}

/** Above the third column of tiles. */
@Composable
private fun AssistCircle(strings: CallStrings, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Row(modifier) {
        Spacer(Modifier.weight(2f))
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            Box(
                Modifier
                    .callButton(strings.callAssist, CircleShape, selected, onClick)
                    .background(Color.Black.copy(alpha = 0.2f))
                    .size(42.dp, 40.dp),
                contentAlignment = Alignment.Center,
            ) {
                TileIcon(CallIcons.Stars, selected, 20.dp)
            }
        }
    }
}

@Composable
private fun CallArea.Keypad(state: InCallState, modifier: Modifier) {
    val color = if (isSystemInDarkTheme()) Color.Black.copy(alpha = 0.4f) else CardColor
    Box(
        modifier
            .background(color, RoundedCornerShape(36.dp))
            .padding(horizontal = 20.dp, vertical = fit(19.dp)),
    ) {
        CallKeypad(
            state,
            Color.White,
            Color.Transparent,
            // In a low window the typed digits need the space.
            keyHeight = fit(65.dp).coerceAtLeast(48.dp),
            digitSize = 35.sp,
            letterSize = 12.dp,
            letterColor = Color.White,
            letterGap = (-4).dp,
        )
    }
}

private class Tile(
    val icon: ImageVector,
    val label: String,
    val selected: Boolean,
    val caption: String = label,
    val onClick: () -> Unit,
)

/** In a low window the tiles are smaller, and only screen readers get their names. */
@Composable
private fun CallArea.Tiles(modifier: Modifier, vararg tiles: Tile) {
    val isDark = isSystemInDarkTheme()
    val isLow = height < 440.dp
    Row(modifier.padding(bottom = fit(12.dp))) {
        for (tile in tiles) {
            val fill = when {
                isDark -> Color.Black.copy(alpha = if (tile.selected) 0.57f else 0.22f)
                else -> Color.White.copy(alpha = if (tile.selected) 1f else 0.25f)
            }
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    Modifier
                        .callButton(tile.label, RoundedCornerShape(26.dp), tile.selected, tile.onClick)
                        .background(fill)
                        .size(if (isLow) 48.dp else 64.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    TileIcon(tile.icon, tile.selected, 32.dp)
                }
                if (!isLow) {
                    CallText(
                        tile.caption,
                        Color.White,
                        12.5.sp,
                        // Room for two lines: the rows stay in place when a headset has a long name.
                        Modifier.heightIn(min = fit(33.dp)).padding(top = 3.dp, start = 2.dp, end = 2.dp),
                        minSize = 10.sp,
                        maxLines = 2,
                    )
                }
            }
        }
    }
}
