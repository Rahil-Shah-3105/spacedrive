import AppKit
import SwiftRs

@objc
public enum AppThemeType: Int {
    case auto = -1
    case light = 0
    case dark = 1
}

private let activityLock = NSLock()
private var activity: NSObjectProtocol?
private var isThemeUpdating = false

@_cdecl("disable_app_nap")
public func disableAppNap(reason: SRString) -> Bool {
	print(">>> Entering disableAppNap(reason=\(reason))")
    activityLock.lock()
    defer { activityLock.unlock() }

    guard activity == nil else {
        return false
    }

    activity = ProcessInfo.processInfo.beginActivity(
        options: .userInitiatedAllowingIdleSystemSleep,
        reason: reason.toString()
    )
	print("<<< Exiting disableAppNap(reason=\(reason))")
    return true
}

@_cdecl("enable_app_nap")
public func enableAppNap() -> Bool {
	print(">>> Entering enableAppNap()")
    activityLock.lock()
    defer { activityLock.unlock() }

    guard let currentActivity = activity else {
        return false
    }

    ProcessInfo.processInfo.endActivity(currentActivity)
    activity = nil
	print("enableAppNap(): activity → \(activity)")
	print("<<< Exiting enableAppNap()")
    return true
}

@_cdecl("lock_app_theme")
public func lockAppTheme(themeType: AppThemeType) {
	print(">>> Entering lockAppTheme(themeType=\(themeType))")
    let theme: NSAppearance?
    switch themeType {
    case .auto:
        theme = nil
		print("lockAppTheme(themeType=\(themeType)): theme → \(theme)")
    case .dark:
        theme = NSAppearance(named: .darkAqua)
    case .light:
        theme = NSAppearance(named: .aqua)
    }

    // Set directly - we're already on the main thread from Tauri
	print("<<< Exiting lockAppTheme(themeType=\(themeType))")
	print("lockAppTheme(themeType=\(themeType)): NSApp.appearance → \(NSApp.appearance)")
    NSApp.appearance = theme
}

@_cdecl("set_titlebar_style")
public func setTitlebarStyle(window: NSWindow, fullScreen: Bool) {
print(">>> Entering setTitlebarStyle(window=\(window),fullScreen=\(fullScreen))")
  // this results in far less visual artifacts if we just manage it ourselves (the native taskbar re-appears when fullscreening/un-fullscreening)
  window.titlebarAppearsTransparent = true
print("setTitlebarStyle(window=\(window),fullScreen=\(fullScreen)): window.titlebarAppearsTransparent → \(window.titlebarAppearsTransparent)")
  if fullScreen { // fullscreen, give control back to the native OS
    window.toolbar = nil
  } else { // non-fullscreen
    // here we create a uniquely identifiable invisible toolbar in order to correctly pad out the traffic lights
    // this MUST be hidden while fullscreen as macos has a unique dropdown bar for that, and it's far easier to just let it do its thing
    let toolbar = NSToolbar(identifier: "window_invisible_toolbar")
    toolbar.showsBaselineSeparator = false
	print("setTitlebarStyle(window=\(window),fullScreen=\(fullScreen)): toolbar → \(toolbar)")
	print("setTitlebarStyle(window=\(window),fullScreen=\(fullScreen)): toolbar.showsBaselineSeparator → \(toolbar.showsBaselineSeparator)")
    window.toolbar = toolbar
  }
print("<<< Exiting setTitlebarStyle(window=\(window),fullScreen=\(fullScreen))")
print("setTitlebarStyle(window=\(window),fullScreen=\(fullScreen)): window.titleVisibility → \(window.titleVisibility)")
  window.titleVisibility = fullScreen ? .visible : .hidden
}

@_cdecl("share_items")
public func shareItems(paths: SRString) -> Bool {
	print(">>> Entering shareItems(paths=\(paths))")
    // Split null-separated paths (similar to open_file_path_with pattern)
    let pathStrings = paths.toString().components(separatedBy: "\0").filter { !$0.isEmpty }
	print("shareItems(paths=\(paths)): pathStrings → \(pathStrings)")
	print("shareItems(paths=\(paths)): urls → \(urls)")
    let urls = pathStrings.compactMap { URL(fileURLWithPath: $0) }

    guard !urls.isEmpty else {
        return false
    }

    // NSSharingServicePicker must be called on the main thread
    DispatchQueue.main.async {
        guard let window = NSApp.keyWindow else {
            return
        }

        let picker = NSSharingServicePicker(items: urls)

		print("shareItems(paths=\(paths)): picker → \(picker)")
        // Get the mouse location to position the share menu
        let mouseLocation = NSEvent.mouseLocation
        let windowFrame = window.frame
        let pointInWindow = NSPoint(
            x: mouseLocation.x - windowFrame.origin.x,
            y: mouseLocation.y - windowFrame.origin.y
        )

        // Show the picker at the mouse location
        picker.show(relativeTo: NSRect(origin: pointInWindow, size: .zero), of: window.contentView!, preferredEdge: NSRectEdge.minY)
    }

	print("<<< Exiting shareItems(paths=\(paths))")
    return true
}
