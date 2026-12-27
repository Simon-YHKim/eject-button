import AudioToolbox
import AVFAudio
import Foundation

@MainActor
final class Ringer {
  /// What the user can choose besides the default. No app may use the ringtones of iOS.
  nonisolated static let sounds = ["bell", "digital", "chime", "upbeat"]

  private var player: AVAudioPlayer?
  private var vibration: Task<Void, Never>?

  func start(_ profile: CallProfile) {
    if profile.ringtone { play(profile.ringtoneSound, loops: -1) }
    if profile.vibration ?? true {
      vibration = Task {
        while !Task.isCancelled {
          AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
          try? await Task.sleep(for: .seconds(2))
        }
      }
    }
  }

  /// `sound` is one of `sounds` or nil for the default.
  func play(_ sound: String?, loops: Int = 0) {
    stop()
    let file = sound.flatMap { Self.sounds.contains($0) ? "ringtone-\($0)" : nil } ?? "ringtone"
    guard let url = Bundle.main.url(forResource: file, withExtension: "wav") else { return }
    do {
      let player = try AVAudioPlayer(contentsOf: url)
      player.numberOfLoops = loops
      let session = AVAudioSession.sharedInstance()
      try session.setCategory(.soloAmbient)
      try session.setActive(true)
      self.player = player
      if !player.play() { stop() }
      if loops == 0 {
        // Gives the sound back to the music of the user.
        Task {
          try? await Task.sleep(for: .seconds(player.duration))
          if self.player === player { stop() }
        }
      }
    } catch {
      // The call can still vibrate.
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
