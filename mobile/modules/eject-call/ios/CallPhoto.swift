import ExpoModulesCore
import PhotosUI
import UIKit
import UniformTypeIdentifiers

/// The picture behind the call that the app draws. It is a copy, because the app may read the
/// original only once, and it is already as dark as white text needs it.
enum CallPhoto {
  /// Longest side in pixels. Enough for the screen of a large phone.
  private static let maxSize = 2400
  /// With this brightness white text has a contrast of more than 4.5:1.
  private static let maxBrightness = 0.36

  private static let folder = URL.applicationSupportDirectory.appending(path: "call_photo")

  /// Returns the path of the copy.
  static func save(_ photo: URL) throws -> String {
    let options =
      [
        kCGImageSourceCreateThumbnailFromImageAlways: true,
        kCGImageSourceCreateThumbnailWithTransform: true,
        kCGImageSourceThumbnailMaxPixelSize: maxSize,
      ] as CFDictionary
    guard let source = CGImageSourceCreateWithURL(photo as CFURL, nil),
      let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options)
    else { throw UnreadablePhotoException() }

    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let copy = folder.appending(path: "\(UUID().uuidString).jpg")
    try darkened(image).write(to: copy)
    return copy.path
  }

  /// iOS moves the folder of the app with every update, so only the name of the file counts.
  static func find(_ path: String) -> String? {
    let copy = folder.appending(path: (path as NSString).lastPathComponent)
    return FileManager.default.fileExists(atPath: copy.path) ? copy.path : nil
  }

  /// Deletes the copies the user no longer uses.
  static func keepOnly(_ path: String?) {
    let name = path.map { ($0 as NSString).lastPathComponent }
    let copies = try? FileManager.default.contentsOfDirectory(
      at: folder, includingPropertiesForKeys: nil)
    for copy in copies ?? [] where copy.lastPathComponent != name {
      try? FileManager.default.removeItem(at: copy)
    }
  }

  private static func darkened(_ image: CGImage) -> Data {
    let area = CGRect(x: 0, y: 0, width: image.width, height: image.height)
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let renderer = UIGraphicsImageRenderer(bounds: area, format: format)
    return renderer.jpegData(withCompressionQuality: 0.9) { _ in
      UIImage(cgImage: image).draw(in: area)
      UIColor.black.withAlphaComponent(shade(for: image)).setFill()
      UIRectFillUsingBlendMode(area, .normal)
    }
  }

  /// How much black makes the brightest part of the picture dark enough.
  private static func shade(for image: CGImage) -> Double {
    // One gray pixel for each part of the picture, about as large as a letter of the name.
    let (columns, rows) = (20, 40)
    var parts = [UInt8](repeating: 0, count: columns * rows)
    parts.withUnsafeMutableBytes { pixels in
      let context = CGContext(
        data: pixels.baseAddress, width: columns, height: rows, bitsPerComponent: 8,
        bytesPerRow: columns, space: CGColorSpaceCreateDeviceGray(),
        bitmapInfo: CGImageAlphaInfo.none.rawValue)
      context?.interpolationQuality = .high
      context?.draw(image, in: CGRect(x: 0, y: 0, width: columns, height: rows))
    }
    let brightest = Double(parts.max() ?? 0) / 255
    return min(max(1 - maxBrightness / max(brightest, 0.01), 0.2), 1)
  }
}

/// The photo picker of the system. It needs no permission, because the app gets only the chosen
/// picture.
@MainActor
final class PhotoPicker: NSObject {
  private static weak var current: PHPickerViewController?
  private var answer: CheckedContinuation<NSItemProvider?, Never>?

  /// Returns the path of a copy, or nil if the user chose none.
  func pick(from presenter: UIViewController) async throws -> String? {
    var configuration = PHPickerConfiguration()
    configuration.filter = .images
    let picker = PHPickerViewController(configuration: configuration)
    picker.delegate = self
    picker.presentationController?.delegate = self
    Self.current = picker
    let chosen: NSItemProvider? = await withCheckedContinuation { answer in
      self.answer = answer
      presenter.present(picker, animated: true)
    }
    guard let chosen else { return nil }
    return try await withCheckedThrowingContinuation {
      (copied: CheckedContinuation<String?, Error>) in
      _ = chosen.loadFileRepresentation(forTypeIdentifier: UTType.image.identifier) { file, _ in
        // iOS deletes the file as soon as this returns.
        copied.resume(
          with: Result {
            guard let file else { throw UnreadablePhotoException() }
            return try CallPhoto.save(file)
          })
      }
    }
  }

  /// It would cover the call.
  static func close() {
    guard let picker = current else { return }
    (picker.delegate as? PhotoPicker)?.finish(nil)
    picker.dismiss(animated: false)
  }

  private func finish(_ photo: NSItemProvider?) {
    answer?.resume(returning: photo)
    answer = nil
  }
}

extension PhotoPicker: PHPickerViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
  nonisolated func picker(
    _ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]
  ) {
    MainActor.assumeIsolated {
      // Only then can another one open.
      picker.dismiss(animated: true) { self.finish(results.first?.itemProvider) }
    }
  }

  /// The user pulled it down.
  nonisolated func presentationControllerDidDismiss(_ controller: UIPresentationController) {
    MainActor.assumeIsolated { finish(nil) }
  }
}

final class UnreadablePhotoException: Exception {
  override var reason: String { "This phone cannot read the picture" }
}
