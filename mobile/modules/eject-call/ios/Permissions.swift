import AlarmKit
import UIKit
import UserNotifications

/// `Permission` and `PermissionStatus` in JavaScript. iOS has only two of them.
enum Permissions {
  static func status(_ permission: String) -> String {
    switch permission {
    case "notifications":
      switch notificationStatus() {
      case .authorized: return "granted"
      case .notDetermined: return "undetermined"
      default: return "denied"
      }
    case "alarm":
      guard #available(iOS 26.1, *) else { return "unavailable" }
      switch AlarmManager.shared.authorizationState {
      case .authorized: return "granted"
      case .notDetermined: return "undetermined"
      default: return "denied"
      }
    default:
      return "unavailable"
    }
  }

  /// The app is asleep after a long wait, so only an alarm or a notification can reach the user.
  static var canWakeUser: Bool {
    status("alarm") == "granted" || status("notifications") == "granted"
  }

  /// iOS shows its prompt only once. After that, the choice can be changed in Settings.
  @MainActor
  static func request(_ permission: String) async {
    switch permission {
    case "notifications":
      let center = UNUserNotificationCenter.current()
      if await center.notificationSettings().authorizationStatus == .notDetermined {
        _ = try? await center.requestAuthorization(options: [.alert, .sound])
      } else {
        await openSettings(UIApplication.openNotificationSettingsURLString)
      }
    case "alarm":
      guard #available(iOS 26.1, *) else { return }
      if AlarmManager.shared.authorizationState == .notDetermined {
        _ = try? await AlarmManager.shared.requestAuthorization()
      } else {
        await openSettings(UIApplication.openSettingsURLString)
      }
    default:
      break
    }
  }

  @MainActor
  private static func openSettings(_ page: String) async {
    guard let url = URL(string: page) else { return }
    await UIApplication.shared.open(url)
  }

  /// JavaScript asks synchronously, but iOS only answers through a callback.
  private static func notificationStatus() -> UNAuthorizationStatus {
    let answer = Answer()
    UNUserNotificationCenter.current().getNotificationSettings { settings in
      answer.status = settings.authorizationStatus
      answer.ready.signal()
    }
    answer.ready.wait()
    return answer.status
  }

  private final class Answer: @unchecked Sendable {
    let ready = DispatchSemaphore(value: 0)
    var status = UNAuthorizationStatus.notDetermined
  }
}
