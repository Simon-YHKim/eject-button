import ExpoModulesCore
import SwiftUI

/// The preview in the settings. It has no `style`, because iOS draws the real call screen.
public final class CallPreviewView: ExpoView {
  var screen = CallScreen() {
    didSet { hosting.rootView = screen }
  }
  private let hosting = UIHostingController(rootView: CallScreen())

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    hosting.safeAreaRegions = []
    hosting.view.frame = bounds
    hosting.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    addSubview(hosting.view)
  }
}
