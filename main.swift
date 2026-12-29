// A plain app without React Native: writes down what iOS does with each touch.
import UIKit
import os

let log = Logger(subsystem: "touch", category: "touch")

final class Page: UIViewController {
  let button = UIButton(type: .system)
  var count = 0
  override func viewDidLoad() {
    view.backgroundColor = .white
    button.setTitle("Control", for: .normal)
    button.frame = CGRect(x: 120, y: 776, width: 162, height: 48)
    button.addAction(UIAction { [weak self] _ in
      guard let self else { return }
      count += 1
      view.backgroundColor = count % 2 == 0 ? .white : .systemGray6
      log.notice("TOUCH pressed")
    }, for: .touchUpInside)
    button.addAction(UIAction { _ in log.notice("TOUCH cancelled") }, for: .touchCancel)
    button.addAction(UIAction { _ in log.notice("TOUCH down") }, for: .touchDown)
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
