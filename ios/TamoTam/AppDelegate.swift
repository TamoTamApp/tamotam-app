internal import Expo
import FirebaseCore
import GoogleMaps
import ObjectiveC
import React
import ReactAppDependencyProvider

@main
class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {
  var window: UIWindow?

  var reactNativeDelegate: ExpoReactNativeFactoryDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // The iOS 27 simulator rejects NSDataWritingAtomic in tmp (EPERM). React
    // Native uses that option when saving the Metro bundle, so drop it.
    swizzleDevBundleWrite()

    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    if let mapsApiKey = RNCConfig.env(for: "GOOGLE_MAPS_API") {
      GMSServices.provideAPIKey(mapsApiKey)
    }

    // The window is created and React Native is started by `SceneDelegate` under the
    // scene-based life cycle (required by the iOS 27 SDK).
// @generated begin @react-native-firebase/app-didFinishLaunchingWithOptions - expo prebuild (DO NOT MODIFY) sync-10e8520570672fd76b2403b7e1e27f5198a6349a
FirebaseApp.configure()
// @generated end @react-native-firebase/app-didFinishLaunchingWithOptions
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}

private let installDevBundleWriteSwizzle: Void = swizzleDevBundleWrite()

private func swizzleDevBundleWrite() {
  let selectorName = "writeToFile:options:error:"
  let classNames = ["NSData", "NSMutableData", "__NSCFData"]
  for className in classNames {
    guard let cls = NSClassFromString(className) else {
      NSLog("TamoTam swizzle: missing class \(className)")
      continue
    }
    let selector = NSSelectorFromString(selectorName)
    guard let method = class_getInstanceMethod(cls, selector) else {
      NSLog("TamoTam swizzle: \(className) has no \(selectorName)")
      continue
    }
    let original = method_getImplementation(method)
    typealias WriteFn = @convention(c) (
      AnyObject, Selector, NSString, UInt, UnsafeMutablePointer<NSError?>?
    ) -> Bool
    let block: @convention(block) (
      AnyObject, NSString, UInt, UnsafeMutablePointer<NSError?>?
    ) -> Bool = { obj, path, options, error in
      var writeOptions = options
      if path.contains("ReactNativeDevBundle.js") {
        NSLog("TamoTam swizzle: stripping atomic write for \(path)")
        writeOptions &= ~UInt(NSData.WritingOptions.atomic.rawValue)
      }
      let write = unsafeBitCast(original, to: WriteFn.self)
      return write(obj, selector, path, writeOptions, error)
    }
    method_setImplementation(method, imp_implementationWithBlock(block))
    NSLog("TamoTam swizzle: installed \(className) \(selectorName)")
  }
}

class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
  // Extension point for config-plugins

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    // needed to return the correct URL for expo-dev-client.
    bridge.bundleURL ?? bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: ".expo/.virtual-metro-entry")
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
