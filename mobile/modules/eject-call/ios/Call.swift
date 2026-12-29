import Foundation

public enum Trigger: String, Codable, Sendable {
  case button, shortcut
}

public enum StartResult: String, Sendable {
  case ok, busy, unsupported
}

enum Phase: String, Codable {
  case countdown, ringing, inCall
}

enum EndReason: String {
  case declined, hungUp, missed, realCall, cancelled, failed
}

/// The part of the JavaScript `CallProfile` that iOS can use.
struct CallProfile: Codable {
  let callerName: String
  let callerLabels: [String]
  let contactNumber: String?
  var delaySeconds: Double
  let ringtone: Bool
  /// One of `Ringer.sounds` or the path of an `OwnRingtone`. The default if it is missing.
  let ringtoneSound: String?
  let vibration: Bool?
  let strings: [String: String]
}

struct Call: Codable {
  let id: UUID
  let trigger: Trigger
  private(set) var profile: CallProfile
  private(set) var label: String
  var phase = Phase.countdown
  let firesAt: Date
  var answeredAt: Date?
  var inApp = false

  // Only countdowns are saved. Older ones have no inApp key.
  private enum CodingKeys: String, CodingKey {
    case id, trigger, profile, label, phase, firesAt, answeredAt
  }

  init(trigger: Trigger, profile: CallProfile) {
    id = UUID()
    self.trigger = trigger
    self.profile = profile
    label = profile.callerLabels.randomElement() ?? ""
    firesAt = Date().addingTimeInterval(profile.delaySeconds)
  }

  /// The settings stay open during a countdown, so the call follows what they say when it rings.
  mutating func follow(_ profile: CallProfile) {
    self.profile = profile
    label = profile.callerLabels.randomElement() ?? ""
  }

  /// `CallState` in JavaScript.
  var state: [String: Any] {
    var state: [String: Any] = [
      "phase": phase.rawValue,
      "trigger": trigger.rawValue,
      "firesAt": phase == .countdown ? milliseconds(firesAt) : NSNull(),
      "answeredAt": answeredAt.map(milliseconds) ?? NSNull(),
    ]
    if inApp { state["inApp"] = true }
    return state
  }

  /// `HistoryEntry` in JavaScript.
  func historyEntry(_ reason: EndReason) -> [String: Any] {
    [
      "id": id.uuidString,
      "callerName": profile.callerName,
      "trigger": trigger.rawValue,
      "reason": reason.rawValue,
      "at": milliseconds(answeredAt ?? Date()),
      "legacyDate": NSNull(),
      "durationSeconds": answeredAt.map { Int(Date().timeIntervalSince($0)) } ?? 0,
    ]
  }
}

private func milliseconds(_ date: Date) -> Any {
  (date.timeIntervalSince1970 * 1000).rounded()
}
