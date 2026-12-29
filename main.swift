// A plain app without React Native: writes down what iOS does with each touch.
import UIKit
import os

let log = Logger(subsystem: "touch", category: "touch")

final class Page: UIViewController {
  var count = 0
  override func viewDidLoad() {
    view.backgroundColor = .white
    // The same places as "Look around first" and the gear in our app.
    add("Bottom", CGRect(x: 120, y: 776, width: 162, height: 48))
    add("Top", CGRect(x: 340, y: 66, width: 60, height: 48))
  }
  func add(_ name: String, _ frame: CGRect) {
    let button = UIButton(type: .system)
    button.setTitle(name, for: .normal)
    button.frame = frame
    button.addAction(UIAction { [weak self] _ in
      guard let self else { return }
      count += 1
      view.backgroundColor = count % 2 == 0 ? .white : .systemGray6
      log.notice("TOUCH pressed \(name, privacy: .public)")
    }, for: .touchUpInside)
    button.addAction(UIAction { _ in log.notice("TOUCH cancelled \(name, privacy: .public)") }, for: .touchCancel)
    view.addSubview(button)
  }
}

@main final class App: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds)
    window?.rootViewController = Page()
    window?.makeKeyAndVisible()
    return true
  }
}
