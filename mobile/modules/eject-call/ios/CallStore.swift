import Foundation

/// Everything that outlives the process, as JSON in UserDefaults, and the current state.
/// JavaScript reads it on its own thread while the engine writes on the main thread.
enum CallStore {
  static let idle: [String: Any] = [
    "phase": "idle", "trigger": NSNull(), "firesAt": NSNull(), "answeredAt": NSNull(),
  ]

  private static let historyLimit = 50
  private static let defaultSettings: [String: Any] = [
    "theme": "system",
    "language": NSNull(),
    "ringtone": true,
    "ringtoneSound": NSNull(),
    "vibration": true,
    "callStyle": "auto",
    "callPhoto": NSNull(),
    "selectedCallerId": NSNull(),
    "delaySeconds": 0,
    "customDelaySeconds": 60,
    "volumePattern": [String](),
    "customCallers": [Any](),
    "hiddenPresetIds": [String](),
    "introSeen": false,
    "hasShared": false,
    "callCount": 0,
    "reviewRequested": false,
    "isPremium": false,
    "adsRemoved": false,
  ]

  private static let defaults = UserDefaults.standard
  private static let lock = NSLock()
  private static var currentState = idle

  static var state: [String: Any] {
    get { lock.withLock { currentState } }
    set { lock.withLock { currentState = newValue } }
  }

  static var profile: CallProfile? {
    defaults.data(forKey: "profile").flatMap {
      try? JSONDecoder().decode(CallProfile.self, from: $0)
    }
  }

  /// An incomplete profile fails here, where JavaScript sees it, and not when the call is due.
  static func saveProfile(_ profile: [String: Any]) throws {
    let data = try JSONSerialization.data(withJSONObject: profile)
    _ = try JSONDecoder().decode(CallProfile.self, from: data)
    defaults.set(data, forKey: "profile")
  }

  /// The countdown, so that it survives the end of the process.
  static var waitingCall: Call? {
    get {
      defaults.data(forKey: "waitingCall").flatMap {
        try? JSONDecoder().decode(Call.self, from: $0)
      }
    }
    set {
      let data = newValue.flatMap { try? JSONEncoder().encode($0) }
      defaults.set(data, forKey: "waitingCall")
    }
  }

  static var settings: [String: Any] {
    lock.withLock { readSettings() }
  }

  static func updateSettings(_ patch: [String: Any]) {
    lock.withLock { write(readSettings().merging(patch) { $1 }, "settings") }
    if let photo = patch["callPhoto"] { CallPhoto.keepOnly(photo as? String) }
  }

  static func countCall() {
    lock.withLock {
      var settings = readSettings()
      settings["callCount"] = (settings["callCount"] as? Int ?? 0) + 1
      write(settings, "settings")
    }
  }

  /// Newest first.
  static var history: [[String: Any]] {
    lock.withLock { read("history") ?? [] }
  }

  static func addHistory(_ entry: [String: Any]) {
    lock.withLock {
      let older: [[String: Any]] = read("history") ?? []
      write(Array(([entry] + older).prefix(historyLimit)), "history")
    }
  }

  static func clearHistory() {
    lock.withLock { defaults.removeObject(forKey: "history") }
  }

  static var disguise: String {
    get { defaults.string(forKey: "disguise") ?? "none" }
    set { defaults.set(newValue, forKey: "disguise") }
  }

  private static func readSettings() -> [String: Any] {
    var saved: [String: Any] = read("settings") ?? [:]
    if let photo = saved["callPhoto"] as? String {
      saved["callPhoto"] = CallPhoto.find(photo)
    }
    return defaultSettings.merging(saved) { $1 }
  }

  private static func read<T>(_ key: String) -> T? {
    guard let data = defaults.data(forKey: key) else { return nil }
    return (try? JSONSerialization.jsonObject(with: data)) as? T
  }

  private static func write(_ value: Any, _ key: String) {
    defaults.set(try? JSONSerialization.data(withJSONObject: value), forKey: key)
  }
}
