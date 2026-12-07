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

    // Google Maps 9 draws a blank map on the iOS 27 simulator with the Metal
    // renderer. The simulator uses the OpenGL renderer instead.
    #if targetEnvironment(simulator)
    GMSServices.setMetalRendererEnabled(false)
    #endif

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
      if path.contains("ReactNativeDevBundle.js"), let data = obj as? NSData {
        let filePath = path as String
        unlink(filePath)
        let fd = open(filePath, O_WRONLY | O_CREAT | O_TRUNC, 0o644)
        if fd >= 0 {
          let written = write(fd, data.bytes, data.length)
          close(fd)
          if written == data.length {
            error?.pointee = nil
            return true
          }
        }
        NSLog("TamoTam swizzle: direct bundle write failed errno \(errno) for \(path)")
      }
      let write = unsafeBitCast(original, to: WriteFn.self)
      return write(obj, selector, path, options, error)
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
