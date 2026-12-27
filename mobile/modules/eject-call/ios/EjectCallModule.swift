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

    // Only the system call screen can show the contact poster.
    AsyncFunction("pickCallPhoto") { () -> String? in nil }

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

    View(CallPreviewView.self) {
      Prop("callerName") { (view: CallPreviewView, name: String) in
        view.screen.name = name
      }
      Prop("callerLabel") { (view: CallPreviewView, label: String) in
        view.screen.label = label
      }
      Prop("phase") { (view: CallPreviewView, phase: String) in
        view.screen.answeredAt = phase == "inCall" ? Date() : nil
      }
      Prop("strings") { (view: CallPreviewView, strings: [String: String]) in
        view.screen.strings = strings
      }
    }
  }
}
