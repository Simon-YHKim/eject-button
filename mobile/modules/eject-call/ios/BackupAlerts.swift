import ActivityKit
import AlarmKit
import AppIntents
import SwiftUI
import UserNotifications

/// The buttons of the alarm. App Intents only work from the app target, so the app has a class
/// named `EjectAlarmIntents` that hands them to this pod.
@available(iOS 17.0, *)
public protocol AlarmIntents {
  static func ring(_ id: String) -> any LiveActivityIntent
  static func stop(_ id: String) -> any LiveActivityIntent
}

/// Alerts of the system for a countdown that iOS may suspend before it ends. They come a little
/// later than the call, which removes them when it rings in time.
enum BackupAlerts {
  static func schedule(for call: Call) async {
    var hasAlarm = false
    if #available(iOS 26.1, *), call.profile.delaySeconds > CallEngine.maxCountdownSeconds {
      hasAlarm = await scheduleAlarm(for: call)
    }

    let content = UNMutableNotificationContent()
    content.title = call.profile.callerName
    content.body = call.profile.strings["incomingCall"] ?? ""
    content.sound = call.profile.ringtone ? .defaultRingtone : nil
    content.interruptionLevel = .timeSensitive
    let wait = max(0, call.firesAt.timeIntervalSinceNow) + (hasAlarm ? 30 : 5)
    let request = UNNotificationRequest(
      identifier: call.id.uuidString,
      content: content,
      trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false))
    try? await UNUserNotificationCenter.current().add(request)
  }

  static func remove(_ id: UUID) {
    let center = UNUserNotificationCenter.current()
    center.removePendingNotificationRequests(withIdentifiers: [id.uuidString])
    center.removeDeliveredNotifications(withIdentifiers: [id.uuidString])
    if #available(iOS 26.1, *) {
      // One is for an alarm that is ringing, the other for one that still waits.
      try? AlarmManager.shared.stop(id: id)
      try? AlarmManager.shared.cancel(id: id)
    }
  }

  @available(iOS 26.1, *)
  private static func scheduleAlarm(for call: Call) async -> Bool {
    guard AlarmManager.shared.authorizationState == .authorized,
      let intents = NSClassFromString("EjectAlarmIntents") as? AlarmIntents.Type
    else { return false }

    let alert = AlarmPresentation.Alert(
      title: LocalizedStringResource(stringLiteral: call.profile.callerName),
      secondaryButton: AlarmButton(
        text: "callNow", textColor: .white, systemImageName: "phone.fill"),
      secondaryButtonBehavior: .custom)
    let attributes = AlarmAttributes<NoMetadata>(
      presentation: AlarmPresentation(alert: alert), tintColor: .blue)
    let configuration = AlarmManager.AlarmConfiguration<NoMetadata>.alarm(
      schedule: .fixed(call.firesAt.addingTimeInterval(2)),
      attributes: attributes,
      stopIntent: intents.stop(call.id.uuidString),
      secondaryIntent: intents.ring(call.id.uuidString),
      sound: call.profile.ringtone ? .default : .named("silence.wav"))
    let alarm = try? await AlarmManager.shared.schedule(id: call.id, configuration: configuration)
    return alarm != nil
  }
}

@available(iOS 26.0, *)
private struct NoMetadata: AlarmMetadata {}
