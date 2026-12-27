import AudioToolbox
import AVFAudio
import Foundation

@MainActor
final class Ringer {
  private var player: AVAudioPlayer?
  private var vibration: Task<Void, Never>?

  func start(_ profile: CallProfile) {
    if profile.ringtone, let url = Bundle.main.url(forResource: "ringtone", withExtension: "wav") {
      do {
        let sound = try AVAudioPlayer(contentsOf: url)
        sound.numberOfLoops = -1
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.soloAmbient)
        try session.setActive(true)
        player = sound
        if !sound.play() { stop() }
      } catch {
        // The call can still vibrate.
      }
    }

    if profile.vibration ?? true {
      vibration = Task {
        while !Task.isCancelled {
          AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
          try? await Task.sleep(for: .seconds(2))
        }
      }
    }
  }

  func stop() {
    vibration?.cancel()
    vibration = nil
    guard let player else { return }
    player.stop()
    self.player = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
}
