import Expo
import React
import ReactAppDependencyProvider

@UIApplicationMain
public class AppDelegate: ExpoAppDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ExpoReactNativeFactoryDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
	print(">>> Entering application(application=\(application),launchOptions=\(launchOptions))")
    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

	print("application(application=\(application),launchOptions=\(launchOptions)): factory → \(factory)")
	print("application(application=\(application),launchOptions=\(launchOptions)): delegate → \(delegate)")
    reactNativeDelegate = delegate
	print("application(application=\(application),launchOptions=\(launchOptions)): reactNativeDelegate → \(reactNativeDelegate)")
	print("application(application=\(application),launchOptions=\(launchOptions)): reactNativeFactory → \(reactNativeFactory)")
    reactNativeFactory = factory
    bindReactNativeFactory(factory)

#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif
	print("application(application=\(application),launchOptions=\(launchOptions)): window → \(window)")

	print("<<< Exiting application(application=\(application),launchOptions=\(launchOptions))")
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
	print(">>> Entering application(app=\(app),url=\(url),options=\(options))")
	print("<<< Exiting application(app=\(app),url=\(url),options=\(options))")
  }

  // Linking API
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    return super.application(app, open: url, options: options) || RCTLinkingManager.application(app, open: url, options: options)
  }

  // Universal Links
  public override func application(
    _ application: UIApplication,
    continue userActivity: NSUserActivity,
	print(">>> Entering application(application=\(application),userActivity=\(userActivity),restorationHandler=\(restorationHandler))")
	print("application(application=\(application),userActivity=\(userActivity),restorationHandler=\(restorationHandler)): result → \(result)")
	print("<<< Exiting application(application=\(application),userActivity=\(userActivity),restorationHandler=\(restorationHandler))")
    restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void
  ) -> Bool {
    let result = RCTLinkingManager.application(application, continue: userActivity, restorationHandler: restorationHandler)
    return super.application(application, continue: userActivity, restorationHandler: restorationHandler) || result
  }
}

class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
  // Extension point for config-plugins

  override func sourceURL(for bridge: RCTBridge) -> URL? {
	print(">>> Entering sourceURL(bridge=\(bridge))")
    // needed to return the correct URL for expo-dev-client.
    bridge.bundleURL ?? bundleURL()
	print("<<< Exiting sourceURL(bridge=\(bridge))")
  }

  override func bundleURL() -> URL? {
print(">>> Entering bundleURL()")
#if DEBUG
	print("<<< Exiting bundleURL()")
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: ".expo/.virtual-metro-entry")
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
