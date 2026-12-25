import AppIntents
import Foundation
internal import EjectCall

// iOS finds App Intents only in the app target, so the config plugin copies this file there.

struct CallMeIntent: AppIntent {
  static let title: LocalizedStringResource = "Call me"

  @MainActor
  func perform() async throws -> some IntentResult {
    guard await CallEngine.shared.start(.shortcut) != .unsupported else { throw CallFailed() }
    return .result()
  }
}

struct CallFailed: Error, CustomLocalizedStringResourceConvertible {
  var localizedStringResource: LocalizedStringResource { "startFailed" }
}

struct CallShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: CallMeIntent(),
      phrases: ["Call me with \(.applicationName)"],
      shortTitle: "Call me",
      systemImageName: "phone.fill"
    )
  }
}

/// A `LiveActivityIntent` runs in the app process without opening the app.
@available(iOS 17.0, *)
struct RingAlarmIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "callNow"
  static let isDiscoverable = false

  @MainActor
  func perform() async throws -> some IntentResult {
    guard await CallEngine.shared.ring() else { throw CallFailed() }
    return .result()
  }
}

@available(iOS 17.0, *)
struct StopAlarmIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "cancel"
  static let isDiscoverable = false

  @MainActor
  func perform() async throws -> some IntentResult {
    CallEngine.shared.cancel()
    return .result()
  }
}

/// The pod looks this class up by name, because it cannot refer to types of the app.
@available(iOS 17.0, *)
@objc(EjectAlarmIntents)
final class EjectAlarmIntents: NSObject, AlarmIntents {
  static var ring: any LiveActivityIntent { RingAlarmIntent() }
  static var stop: any LiveActivityIntent { StopAlarmIntent() }
}
