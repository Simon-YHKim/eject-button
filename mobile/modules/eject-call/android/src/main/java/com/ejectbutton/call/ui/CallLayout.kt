package com.ejectbutton.call.ui

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.calculateEndPadding
import androidx.compose.foundation.layout.calculateStartPadding
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min

/** True in the style picker: fixed insets, no timer, no endless animation. */
val LocalCallPreview = staticCompositionLocalOf { false }

/** Space a style may use: the window without its insets, or one half of it in [twoPane] mode. */
class CallArea(val width: Dp, val height: Dp, val twoPane: Boolean)

private val MaxContentWidth = 480.dp
private val PreviewInsets = PaddingValues(top = 36.dp, bottom = 24.dp)

/**
 * Lays out a call screen in any window: [caller] at the top and [controls] at the bottom, or side by
 * side when the window is low and wide. On tablets the content stays a centred column.
 *
 * Children marked [optional] are left out when they do not fit. All others are measured from the
 * bottom up, so the buttons get their full size first and the caller's name gets what is left.
 *
 * @param panel drawn behind the controls up to the window edges, so it gets the insets.
 * @param sheet drawn over everything up to the window edges.
 */
@Composable
fun CallLayout(
    background: Modifier,
    dark: Boolean,
    panel: @Composable CallArea.(insets: PaddingValues) -> Unit = {},
    sheet: @Composable BoxScope.(insets: PaddingValues) -> Unit = {},
    caller: @Composable CallArea.() -> Unit,
    controls: @Composable CallArea.() -> Unit,
) {
    val preview = LocalCallPreview.current
    CompositionLocalProvider(
        // The sides of accept and decline are part of a style and must not follow the language.
        LocalLayoutDirection provides LayoutDirection.Ltr,
        LocalIndication provides ripple(color = if (dark) Color.White else Color.Black),
    ) {
        BoxWithConstraints(background.fillMaxSize()) {
            val insets = if (preview) PreviewInsets else WindowInsets.safeDrawing.asPaddingValues()
            val left = insets.calculateStartPadding(LayoutDirection.Ltr)
            val right = insets.calculateEndPadding(LayoutDirection.Ltr)
            val height = maxHeight - insets.calculateTopPadding() - insets.calculateBottomPadding()
            if (maxHeight < 480.dp && maxWidth > maxHeight) {
                val callerWidth = maxWidth * 0.45f
                val controlsWidth = maxWidth - callerWidth
                val callerArea = CallArea(callerWidth - left, height, twoPane = true)
                val controlsArea = CallArea(min(controlsWidth - right, MaxContentWidth), height, twoPane = true)
                Row {
                    Pane(Modifier.width(callerWidth), insets.copy(right = 0.dp), listOf({ callerArea.caller() }))
                    val controlsInsets = insets.copy(left = 0.dp)
                    Pane(
                        Modifier.width(controlsWidth),
                        controlsInsets,
                        listOf({ controlsArea.controls() }),
                        panel = { controlsArea.panel(controlsInsets) },
                    )
                }
            } else {
                val area = CallArea(min(maxWidth - left - right, MaxContentWidth), height, twoPane = false)
                Pane(
                    Modifier,
                    insets,
                    listOf({ area.caller() }, { area.controls() }),
                    panel = { area.panel(PaddingValues(left, 0.dp, right, insets.calculateBottomPadding())) },
                )
            }
            sheet(insets)
        }
    }
}

/** Marks a child of [CallLayout] that may be left out. The highest [order] goes first. */
fun Modifier.optional(order: Int) = layoutId(order)

private fun PaddingValues.copy(
    left: Dp = calculateStartPadding(LayoutDirection.Ltr),
    right: Dp = calculateEndPadding(LayoutDirection.Ltr),
) = PaddingValues(left, calculateTopPadding(), right, calculateBottomPadding())

/** One group is centred vertically. Two groups go to the top and to the bottom. */
@Composable
private fun Pane(
    modifier: Modifier,
    insets: PaddingValues,
    groups: List<@Composable () -> Unit>,
    panel: @Composable () -> Unit = {},
) {
    Layout(listOf(panel) + groups, modifier.fillMaxHeight()) { measurables, constraints ->
        val left = insets.calculateStartPadding(layoutDirection).roundToPx()
        val top = insets.calculateTopPadding().roundToPx()
        val bottom = insets.calculateBottomPadding().roundToPx()
        val available = constraints.maxWidth - left - insets.calculateEndPadding(layoutDirection).roundToPx()
        val width = minOf(available, MaxContentWidth.roundToPx())
        var free = constraints.maxHeight - top - bottom

        val children = measurables.drop(1)
        val fitting = HashMap<Measurable, Placeable>()
        val (optional, required) = children.flatten().partition { it.layoutId is Int }
        for (child in required.asReversed()) {
            val placeable = child.measure(Constraints(maxWidth = width, maxHeight = free))
            fitting[child] = placeable
            free -= placeable.height
        }
        for (child in optional.sortedBy { it.layoutId as Int }) {
            val placeable = child.measure(Constraints(maxWidth = width))
            if (placeable.height > free) break
            fitting[child] = placeable
            free -= placeable.height
        }

        val groupTops = if (children.size == 1) listOf(top + free / 2) else {
            listOf(top, constraints.maxHeight - bottom - children[1].sumOf { fitting[it]?.height ?: 0 })
        }
        val panelTop = if (children.size == 1) 0 else groupTops[1]
        val panels = measurables[0].map {
            it.measure(Constraints.fixed(constraints.maxWidth, constraints.maxHeight - panelTop))
        }
        layout(constraints.maxWidth, constraints.maxHeight) {
            panels.forEach { it.place(0, panelTop) }
            children.forEachIndexed { index, group ->
                var y = groupTops[index]
                group.mapNotNull(fitting::get).forEach {
                    it.place(left + (available - it.width) / 2, y)
                    y += it.height
                }
            }
        }
    }
}
