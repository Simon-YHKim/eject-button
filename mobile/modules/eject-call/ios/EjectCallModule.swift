import ExpoModulesCore
import UIKit

public final class EjectCallModule: Module {
  private static let icons = [
    "calculator": "IconGrid", "memo": "IconLines", "weather": "IconCloud", "clock": "IconDial",
  ]

  public func definition() -> ModuleDefinition {
    Name("EjectCall")

    Events("onStateChange", "onVolumeStep", "onHistoryChange")

    OnCreate {
      DispatchQueue.main.async { [weak self] in
        CallEngine.shared.emit = { name, body in self?.sendEvent(name, body) }
        SoundPicker.hasSongs = UIApplication.shared.canOpenURL(URL(string: "music://")!)
      }
    }

    Function("getState") { () -> [String: Any] in
      CallStore.state
    }

    Function("getCapabilities") { () -> [String: Any] in
      [
        "callStyles": ["system"],
        "autoStyle": "system",
        "backgroundTriggers": [String](),
        "disguises": ["none", "calculator", "memo", "weather", "clock"],
        "maxCallDelaySeconds": CallEngine.maxCountdownSeconds,
        "ringtones": Ringer.sounds,
        "ringtoneSources": SoundPicker.hasSongs ? ["music", "file"] : ["file"],
      ]
    }

    Function("setProfile") { (profile: [String: Any]) in
      try CallStore.saveProfile(profile)
    }

    AsyncFunction("startCall") { @MainActor () async -> String in
      await CallEngine.shared.start(.button).rawValue
    }

    // iOS apps cannot listen for a shake or the volume buttons in the background.
    AsyncFunction("arm") { (_: String) -> String in
      StartResult.unsupported.rawValue
    }

    Function("answer") {
      DispatchQueue.main.async { CallEngine.shared.answerInApp() }
    }

    Function("cancel") {
      DispatchQueue.main.async { CallEngine.shared.cancel() }
    }

    Function("setVolumeRecording") { (_: Bool) in }

    Function("getPermission") { (permission: String) -> String in
      Permissions.status(permission)
    }

    AsyncFunction("requestPermission") { (permission: String) async -> String in
      await Permissions.request(permission)
      return Permissions.status(permission)
    }

    Function("getSettings") { () -> [String: Any] in
      CallStore.settings
    }

    Function("updateSettings") { (patch: [String: Any]) in
      CallStore.updateSettings(patch)
    }

    AsyncFunction("pickRingtone") { @MainActor (source: String) async throws -> [String: Any]? in
      guard let presenter = self.appContext?.utilities?.currentViewController() else { return nil }
      let picker = SoundPicker()
      let sound =
        source == "music"
        ? try await picker.pickSong(from: presenter) : try await picker.pickFile(from: presenter)
      return sound.map { ["ringtone": true, "ringtoneSound": $0] }
    }
    Function("getRingtoneName") { (sound: String) -> String? in
      OwnRingtone.name(sound)
    }
    Function("playRingtone") { (sound: String?) in
      DispatchQueue.main.async { CallEngine.shared.playRingtone(sound) }
    }
    Function("stopRingtone") {
      DispatchQueue.main.async { CallEngine.shared.stopRingtone() }
    }

    AsyncFunction("pickCallPhoto") { @MainActor () async throws -> String? in
      guard let presenter = self.appContext?.utilities?.currentViewController() else { return nil }
      return try await PhotoPicker().pick(from: presenter)
    }

    Function("getHistory") { () -> [[String: Any]] in
      CallStore.history
    }

    Function("clearHistory") {
      CallStore.clearHistory()
      self.sendEvent("onHistoryChange")
    }

    Function("getDisguise") { () -> String in
      CallStore.disguise
    }

    AsyncFunction("setDisguise") { @MainActor (disguise: String) async throws in
      try await UIApplication.shared.setAlternateIconName(Self.icons[disguise])
      CallStore.disguise = disguise
    }

    // There is no iOS app in Firebase yet.
    Function("setAnalyticsEnabled") { (_: Bool) in }
    Function("logEvent") { (_: String, _: [String: Any]) in }
  }
}
