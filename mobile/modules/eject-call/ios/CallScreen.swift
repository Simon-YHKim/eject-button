import SwiftUI

/// Our own neutral picture of a call for the preview. The real call screen belongs to iOS.
struct CallScreen: View {
  var name = ""
  var label = ""
  /// Nil while the phone rings.
  var answeredAt: Date?
  var strings: [String: String] = [:]

  var body: some View {
    VStack(spacing: 8) {
      Text(name)
        .font(.system(size: 34, weight: .semibold))
        .lineLimit(1)
        .minimumScaleFactor(0.5)
      Text(label).opacity(0.7)
      if let answeredAt {
        Text(answeredAt, style: .timer).opacity(0.7)
      } else {
        Text(text("incomingCall")).opacity(0.7)
      }

      Spacer()

      if answeredAt == nil {
        HStack {
          button("decline", "phone.down.fill", .red)
          Spacer()
          button("accept", "phone.fill", .green)
        }
      } else {
        HStack {
          button("mute", "mic.slash.fill")
          Spacer()
          button("keypad", "circle.grid.3x3.fill")
          Spacer()
          button("speaker", "speaker.wave.2.fill")
        }
        .padding(.bottom, 40)
        button("endCall", "phone.down.fill", .red)
      }
    }
    .foregroundStyle(.white)
    .padding(.horizontal, 36)
    .padding(.top, 88)
    .padding(.bottom, 56)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background(Color(red: 0.04, green: 0.05, blue: 0.06))
  }

  private func button(
    _ key: String, _ symbol: String, _ color: Color = .white.opacity(0.16)
  ) -> some View {
    VStack(spacing: 10) {
      Image(systemName: symbol)
        .font(.system(size: 26))
        .frame(width: 72, height: 72)
        .background(Circle().fill(color))
      Text(text(key)).font(.footnote).lineLimit(1)
    }
    .frame(width: 88)
  }

  private func text(_ key: String) -> String {
    strings[key] ?? ""
  }
}
