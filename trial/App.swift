import AVFAudio
import UIKit

// Does a session that could record ask for the microphone, or crash, when nothing records?
@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  var recorder: AVAudioRecorder?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds)
    window?.rootViewController = UIViewController()
    window?.rootViewController?.view.backgroundColor = .systemTeal
    window?.makeKeyAndVisible()
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.run() }
    return true
  }

  func run() {
    let session = AVAudioSession.sharedInstance()
    func log(_ step: String) {
      let outputs = session.currentRoute.outputs.map(\.portType.rawValue)
      let inputs = session.currentRoute.inputs.map(\.portType.rawValue)
      NSLog("TRIAL %@", "\(step) category=\(session.category.rawValue) permission=\(AVAudioApplication.shared.recordPermission.rawValue) out=\(outputs) in=\(inputs)")
    }
    log("start")
    do {
      try session.setCategory(.playAndRecord, mode: .voiceChat)
      log("category set")
      try session.setActive(true)
      log("active")
      if CommandLine.arguments.contains("record") {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("a.caf")
        recorder = try AVAudioRecorder(url: url, settings: [:])
        NSLog("TRIAL %@", "record started: \(recorder!.record())")
      }
    } catch { NSLog("TRIAL %@", "error \(error)") }
    DispatchQueue.main.asyncAfter(deadline: .now() + 5) { log("5 seconds later, still running") }
  }
}
