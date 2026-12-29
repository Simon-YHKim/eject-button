import AVFoundation
import ExpoModulesCore
import MediaPlayer
import UIKit
import UniformTypeIdentifiers

/// The song or sound file that the user chose as a ringtone. It is a copy, because the app may read
/// a file only once and a song may leave the phone.
enum OwnRingtone {
  /// A call rings for less than that.
  private static let maxLength = CMTime(seconds: 60, preferredTimescale: 600)

  private static let folder = URL.applicationSupportDirectory.appending(path: "ringtone")

  /// Returns the path of the copy, which has the name of the sound and replaces the last one.
  static func save(_ sound: URL, name: String) async throws -> String {
    let files = FileManager.default
    let copy = files.temporaryDirectory.appending(path: "\(UUID().uuidString).m4a")
    do {
      let asset = AVURLAsset(url: sound)
      let length = try await asset.load(.duration)
      guard
        let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A)
      else { throw UnplayableSoundException() }
      export.timeRange = CMTimeRange(start: .zero, duration: min(length, maxLength))
      try await export.export(to: copy, as: .m4a)
      _ = try AVAudioPlayer(contentsOf: copy)
    } catch {
      try? files.removeItem(at: copy)
      throw UnplayableSoundException()
    }

    // A name of a file has at most 255 bytes.
    var safeName = String(name.map { "/:".contains($0) ? " " : $0 })
    while safeName.utf8.count > 200 { safeName.removeLast() }
    try? files.removeItem(at: folder)
    try files.createDirectory(at: folder, withIntermediateDirectories: true)
    let saved = folder.appending(path: "\(safeName).m4a")
    try files.moveItem(at: copy, to: saved)
    return saved.path
  }

  /// iOS moves the folder of the app with every update, so only the name of the file counts.
  static func find(_ path: String) -> URL? {
    let saved = folder.appending(path: (path as NSString).lastPathComponent)
    return FileManager.default.fileExists(atPath: saved.path) ? saved : nil
  }

  static func name(_ path: String) -> String? {
    find(path)?.deletingPathExtension().lastPathComponent
  }
}

/// The pickers of the system for a sound file or a song.
@MainActor
final class SoundPicker: NSObject {
  /// A song that is not on the phone has no file.
  private typealias Sound = (file: URL?, name: String)

  /// The list of songs belongs to the Music app. Without that app, opening it can crash.
  nonisolated(unsafe) static var hasSongs = false

  private static weak var current: UIViewController?
  private var answer: CheckedContinuation<Sound?, Never>?

  /// Returns the path of a copy, or nil if the user chose none.
  func pickFile(from presenter: UIViewController) async throws -> String? {
    let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.audio], asCopy: true)
    picker.delegate = self
    return try await pick(with: picker, from: presenter)
  }

  /// Only songs that are on the phone and that Apple does not protect. The others can be played, but
  /// Silent mode would not mute them.
  func pickSong(from presenter: UIViewController) async throws -> String? {
    guard await MPMediaLibrary.requestAuthorization() == .authorized else {
      throw NoMusicAccessException()
    }
    let picker = MPMediaPickerController(mediaTypes: .music)
    picker.showsCloudItems = false
    picker.showsItemsWithProtectedAssets = false
    picker.delegate = self
    return try await pick(with: picker, from: presenter)
  }

  private func pick(
    with picker: UIViewController, from presenter: UIViewController
  ) async throws -> String? {
    // A call may have closed the sheet while iOS asked for access to the songs.
    guard presenter.viewIfLoaded?.window != nil else { return nil }
    picker.presentationController?.delegate = self
    Self.current = picker
    let chosen: Sound? = await withCheckedContinuation { answer in
      self.answer = answer
      presenter.present(picker, animated: true)
    }
    guard let chosen else { return nil }
    guard let file = chosen.file else { throw UnplayableSoundException() }
    return try await OwnRingtone.save(file, name: chosen.name)
  }

  /// It would cover the call.
  static func close() {
    guard let picker = current else { return }
    let owner = picker.presentationController?.delegate as? SoundPicker
    owner?.finish(nil)
    picker.dismiss(animated: false)
  }

  private func finish(_ sound: Sound?) {
    answer?.resume(returning: sound)
    answer = nil
  }
}

extension SoundPicker: UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    finish(urls.first.map { ($0, $0.deletingPathExtension().lastPathComponent) })
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    finish(nil)
  }

  /// The user pulled it down.
  func presentationControllerDidDismiss(_ controller: UIPresentationController) {
    finish(nil)
  }
}

extension SoundPicker: MPMediaPickerControllerDelegate {
  nonisolated func mediaPicker(
    _ picker: MPMediaPickerController, didPickMediaItems songs: MPMediaItemCollection
  ) {
    MainActor.assumeIsolated {
      let sound = songs.items.first.map { ($0.assetURL, $0.title ?? "") }
      picker.dismiss(animated: true) { self.finish(sound) }
    }
  }

  nonisolated func mediaPickerDidCancel(_ picker: MPMediaPickerController) {
    MainActor.assumeIsolated {
      picker.dismiss(animated: true) { self.finish(nil) }
    }
  }
}

final class UnplayableSoundException: Exception {
  override var reason: String { "This phone cannot play the sound" }
}

/// JavaScript sees the code ERR_NO_MUSIC_ACCESS.
final class NoMusicAccessException: Exception {
  override var reason: String { "The user does not let the app see the songs" }
}
