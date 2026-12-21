import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      // Sodakku configurations set RNMainComponent in Sodakku/Info-Sodakku.plist.
      // Selorg's Info.plist has none, so Selorg keeps "SelorgPickerApp".
      withModuleName: Bundle.main.object(forInfoDictionaryKey: "RNMainComponent") as? String ?? "SelorgPickerApp",
      in: window,
      launchOptions: launchOptions
    )

    return true
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    // Customer Metro owns :8082 (RN 0.83). This binary is RN 0.87 and must
    // load picker Metro on :8083, or the runtime reports a version mismatch.
    let settings = RCTBundleURLProvider.sharedSettings()
    let stored = settings.jsLocation ?? ""
    let host: String
    if !stored.isEmpty {
      host = String(stored.split(separator: ":").first ?? "localhost")
    } else if let ipPath = Bundle.main.path(forResource: "ip", ofType: "txt"),
              let ip = try? String(contentsOfFile: ipPath, encoding: .utf8)
                .trimmingCharacters(in: .whitespacesAndNewlines),
              !ip.isEmpty {
      host = ip
    } else {
      host = "localhost"
    }
    return RCTBundleURLProvider.jsBundleURL(
      forBundleRoot: "index",
      packagerHost: "\(host):8083",
      enableDev: true,
      enableMinification: false,
      inlineSourceMap: false
    )
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
