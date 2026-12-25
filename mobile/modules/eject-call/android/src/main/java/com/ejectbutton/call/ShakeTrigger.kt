package com.ejectbutton.call

import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.PowerManager
import kotlin.math.sqrt

private const val SHAKE_ACCELERATION = 11f
/** After this long with the screen off, listening costs more battery than it is worth. */
private const val MAX_AWAKE_MILLIS = 2 * 60 * 60_000L

fun isShake(x: Float, y: Float, z: Float) =
    sqrt(x * x + y * y + z * z) - SensorManager.GRAVITY_EARTH > SHAKE_ACCELERATION

/** Listens for a hard shake, also while the screen is off. */
class ShakeTrigger(context: Context, private val onShake: () -> Unit) : AutoCloseable, SensorEventListener {
    private val sensors = context.getSystemService(SensorManager::class.java)
    private val power = context.getSystemService(PowerManager::class.java)
    private val wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "EjectCall:shake")
        .apply { setReferenceCounted(false) }

    /** Most phones have no accelerometer that wakes them up, so they must stay awake themselves. */
    private val wakeUpSensor: Sensor? = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER, true)
    private val screen = context.onBroadcast(Intent.ACTION_SCREEN_ON, Intent.ACTION_SCREEN_OFF) { updateLock() }

    init {
        val sensor = wakeUpSensor ?: sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)
        updateLock()
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (isShake(event.values[0], event.values[1], event.values[2])) onShake()
    }

    override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) = Unit

    override fun close() {
        screen.close()
        sensors.unregisterListener(this)
        wakeLock.release()
    }

    private fun updateLock() {
        if (wakeUpSensor == null && !power.isInteractive) wakeLock.acquire(MAX_AWAKE_MILLIS) else wakeLock.release()
    }
}
