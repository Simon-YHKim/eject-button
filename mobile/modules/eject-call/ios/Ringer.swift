import AudioToolbox
import AVFAudio
import Foundation

@MainActor
final class Ringer {
  /// What the user can choose besides the default. No app may use the ringtones of iOS.
  nonisolated static let sounds = [
    "bell", "digital", "chime", "upbeat", "xylophone", "musicbox", "guitar", "piano", "harp",
    "flute", "pulse", "retro",
  ]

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

  /// `sound` is one of `sounds`, the path of an `OwnRingtone`, or nil for the default.
  func play(_ sound: String?, loops: Int = 0) {
    stop()
    guard let url = sound.flatMap(Self.file) ?? Self.bundled("ringtone") else { return }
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

  private static func file(for sound: String) -> URL? {
    sounds.contains(sound) ? bundled("ringtone_\(sound)") : OwnRingtone.find(sound)
  }

  private static func bundled(_ name: String) -> URL? {
    Bundle.main.url(forResource: name, withExtension: "wav")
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
