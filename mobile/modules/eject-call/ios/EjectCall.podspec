Pod::Spec.new do |s|
  s.name           = 'EjectCall'
  s.version        = '1.0.0'
  s.summary        = 'Native call engine of the app'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.weak_frameworks = 'AlarmKit'

  # AppTarget/ is not part of the pod: the config plugin copies it into the app.
  s.source_files = '*.swift'
  # Android has the sounds in sounds/ too.
  s.resources = '*.wav', 'sounds/raw/*.wav'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
