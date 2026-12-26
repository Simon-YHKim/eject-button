import AVFAudio
import CallKit
import UIKit

/// The one call that can exist, from the countdown to the history entry. It works without
/// JavaScript, because the shortcut and the alarm can start the app in the background.
@MainActor
public final class CallEngine: NSObject {
  public static let shared = CallEngine()

  /// iOS gives about 30 seconds of background time, and ringing needs a few of them.
  nonisolated static let maxCountdownSeconds = 25.0
  private static let ringSeconds = 45.0
  /// A call that is later than this is no longer expected.
  private static let maxDelaySeconds = 600.0

  /// Set by the JavaScript module.
  var emit: ((String, [String: Any]) -> Void)?

  private let provider = CXProvider(configuration: CXProviderConfiguration())
  private let observer = CXCallObserver()
  private var call: Call?
  private var timer: Task<Void, Never>?
  private var backgroundTask = UIBackgroundTaskIdentifier.invalid
  /// `ring` waits here for the answer of iOS.
  private var report: CheckedContinuation<Bool, Never>?

  private override init() {
    super.init()
    provider.setDelegate(self, queue: nil)
    observer.setDelegate(self, queue: nil)
    NotificationCenter.default.addObserver(
      self, selector: #selector(ringWhenDue), name: UIScene.didActivateNotification, object: nil)
    call = CallStore.waitingCall
    publish()
    ringWhenDue()
  }

  public func start(_ trigger: Trigger) async -> StartResult {
    guard call == nil else { return .busy }
    guard !isInRealCall, var profile = CallStore.profile else { return .unsupported }
    // The user may have turned alarms and notifications off since choosing the delay.
    if profile.delaySeconds > Self.maxCountdownSeconds, !Permissions.canWakeUser {
      profile.delaySeconds = Self.maxCountdownSeconds
    }

    let started = Call(trigger: trigger, profile: profile)
    call = started
    if profile.delaySeconds <= 0 { return await ring() ? .ok : .unsupported }

    CallStore.waitingCall = started
    publish()
    ringWhenDue()
    await BackupAlerts.schedule(for: started)
    // It may have ended while the alerts were being scheduled.
    if call?.id != started.id || call?.phase != .countdown { BackupAlerts.remove(started.id) }
    return .ok
  }

  /// Shows the system call screen for the call that is waiting.
  @discardableResult
  public func ring() async -> Bool {
    guard var ringing = call, ringing.phase == .countdown else { return false }
    // After a restart of the app the observer does not report a call that was already there.
    if isInRealCall {
      finish(.realCall)
      return false
    }
    if let profile = CallStore.profile { ringing.follow(profile) }
    ringing.phase = .ringing
    call = ringing
    CallStore.waitingCall = nil
    stayAwake()
    publish()
    // Nobody missed a call that iOS never showed.
    setTimer(Self.ringSeconds) { self.finish(self.report == nil ? .missed : .failed) }

    let id = ringing.id
    let name = ringing.profile.callerName
    let update = CXCallUpdate()
    update.localizedCallerName = name
    let digits = Self.digits(ringing.profile.contactNumber ?? "")
    update.remoteHandle =
      if !digits.isEmpty {
        // With the digits, iOS finds the photo or poster of the contact.
        CXHandle(type: .phoneNumber, value: digits)
      } else {
        CXHandle(type: .generic, value: ringing.label.isEmpty ? name : ringing.label)
      }
    update.hasVideo = false
    update.supportsHolding = false
    update.supportsGrouping = false
    update.supportsUngrouping = false
    update.supportsDTMF = true
    provider.configuration = Self.configuration(for: ringing)

    let shown = await withCheckedContinuation { (report: CheckedContinuation<Bool, Never>) in
      self.report = report
      provider.reportNewIncomingCall(with: id, update: update) { error in
        let shown = error == nil
        Task { @MainActor in
          if self.call?.id == id { self.endReport(shown) }
        }
      }
    }
    if shown {
      BackupAlerts.remove(id)
    } else if call?.id == id {
      // For example, a Focus that does not let calls through.
      finish(.failed, tellSystem: false)
    }
    return shown
  }

  /// The number up to a pause or an extension. Some contacts have full-width digits.
  private static func digits(_ number: String) -> String {
    number.prefix { !",;xX#".contains($0) }
      .compactMap { $0 == "+" ? "+" : $0.wholeNumberValue.map { "\($0)" } }
      .joined()
  }

  private func endReport(_ shown: Bool) {
    report?.resume(returning: shown)
    report = nil
  }

  public func cancel() {
    finish(call?.phase == .inCall ? .hungUp : .cancelled)
  }

  /// "Call now" on the alarm of the call `id`. That call may have been refused in the meantime.
  public func ringFromAlarm(_ id: String) async -> Bool {
    if let call, call.id.uuidString == id {
      // Opening the app may have started it already.
      if call.phase != .countdown { return true }
      if await ring() { return true }
    }
    removeAlerts(id)
    return false
  }

  /// "Stop" on the alarm of the call `id`. A newer call goes on.
  public func stopFromAlarm(_ id: String) {
    if call?.id.uuidString == id { cancel() }
    removeAlerts(id)
  }

  private func removeAlerts(_ id: String) {
    if let id = UUID(uuidString: id) { BackupAlerts.remove(id) }
  }

  /// The only way a call ends, whatever the reason. `tellSystem` is false when iOS already knows.
  private func finish(_ reason: EndReason, tellSystem: Bool = true) {
    guard let ended = call else { return }
    call = nil
    timer?.cancel()
    UIDevice.current.isProximityMonitoringEnabled = false
    CallStore.waitingCall = nil
    // An alarm gets through a Focus that refused the call. Its buttons remove what is left.
    if reason != .failed { BackupAlerts.remove(ended.id) }
    if tellSystem, ended.phase != .countdown {
      provider.reportCall(
        with: ended.id, endedAt: nil, reason: reason == .missed ? .unanswered : .remoteEnded)
    }
    if ended.phase != .countdown, reason != .failed { CallStore.countCall() }
    CallStore.addHistory(ended.historyEntry(reason))
    emit?("onHistoryChange", [:])
    publish()
    letSleep()
    // iOS may reset its call service without an answer. A user who cancelled needs no error message.
    endReport(reason == .cancelled)
  }

  private var isInRealCall: Bool { observer.calls.contains { !$0.hasEnded } }

  private func answer() {
    timer?.cancel()
    call?.phase = .inCall
    call?.answeredAt = Date()
    // A real call starts at the ear. With a category for playback only, iOS turns the speaker on.
    // Nothing records, so iOS should not ask for the microphone. See the test list in README.md.
    try? AVAudioSession.sharedInstance().setCategory(.playAndRecord, mode: .voiceChat)
    // Turns the screen off at the ear while our own call screen is open. A cheek could hang up.
    UIDevice.current.isProximityMonitoringEnabled = true
    publish()
  }

  /// Also runs when the app is opened, which is how a tap on the backup notification starts the
  /// call.
  @objc private func ringWhenDue() {
    guard let call, call.phase == .countdown else { return }
    let wait = call.firesAt.timeIntervalSinceNow
    if wait > 0 {
      stayAwake()
      setTimer(wait) { self.ringWhenDue() }
    } else if wait > -Self.maxDelaySeconds {
      Task { await ring() }
    } else {
      finish(.missed)
    }
  }

  private func publish() {
    let state = call?.state ?? CallStore.idle
    CallStore.state = state
    emit?("onStateChange", state)
  }

  private func setTimer(_ seconds: Double, _ action: @escaping @MainActor () -> Void) {
    timer?.cancel()
    timer = Task {
      try? await Task.sleep(for: .seconds(seconds))
      if !Task.isCancelled { action() }
    }
  }

  private func stayAwake() {
    guard backgroundTask == .invalid else { return }
    backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "call") { self.letSleep() }
  }

  private func letSleep() {
    UIApplication.shared.endBackgroundTask(backgroundTask)
    backgroundTask = .invalid
  }

  private static func configuration(for call: Call) -> CXProviderConfiguration {
    // iOS shows the name of the app above the caller, which gives the call away. Apple no longer
    // supports a name of our own, and there is no other way to ask for one.
    let configuration = CXProviderConfiguration(localizedName: call.profile.accountName ?? "")
    configuration.supportedHandleTypes = [.generic, .phoneNumber]
    configuration.maximumCallGroups = 1
    configuration.maximumCallsPerCallGroup = 1
    configuration.includesCallsInRecents = false
    configuration.ringtoneSound = call.profile.ringtone ? nil : "silence.wav"
    configuration.iconTemplateImageData = icon
    return configuration
  }

  /// A plain dot. iOS shows it on the call screen as the button that opens the app.
  private static let icon = UIGraphicsImageRenderer(size: CGSize(width: 40, height: 40)).pngData { _ in
    UIBezierPath(ovalIn: CGRect(x: 10, y: 10, width: 20, height: 20)).fill()
  }
}

// CallKit calls these on the main queue, see `setDelegate` above.
extension CallEngine: CXProviderDelegate, CXCallObserverDelegate {
  nonisolated public func providerDidReset(_ provider: CXProvider) {
    MainActor.assumeIsolated {
      if let call, call.phase != .countdown { finish(.failed, tellSystem: false) }
    }
  }

  nonisolated public func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    let id = action.callUUID
    MainActor.assumeIsolated {
      if call?.id == id { answer() }
    }
    action.fulfill()
  }

  nonisolated public func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    let id = action.callUUID
    MainActor.assumeIsolated {
      if let call, call.id == id {
        finish(call.phase == .inCall ? .hungUp : .declined, tellSystem: false)
      }
    }
    action.fulfill()
  }

  nonisolated public func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
    action.fulfill()
  }

  /// The keypad works, but nobody hears the tones.
  nonisolated public func provider(_ provider: CXProvider, perform action: CXPlayDTMFCallAction) {
    action.fulfill()
  }

  nonisolated public func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
    // The default. Otherwise an ad after the call would play at the ear.
    try? audioSession.setCategory(.soloAmbient)
  }

  nonisolated public func callObserver(_ callObserver: CXCallObserver, callChanged other: CXCall) {
    guard !other.hasEnded else { return }
    let id = other.uuid
    MainActor.assumeIsolated {
      if let call, call.id != id { finish(.realCall) }
    }
  }
}
