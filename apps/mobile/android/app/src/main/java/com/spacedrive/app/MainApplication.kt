package com.spacedrive.app

import android.app.Application
import android.content.res.Configuration

import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.ReactHost
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactNativeHost

import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ReactNativeHostWrapper
import org.slf4j.LoggerFactory

class MainApplication : Application(), ReactApplication {
private val log = LoggerFactory.getLogger(MainApplication::class.java)

  override val reactNativeHost: ReactNativeHost = ReactNativeHostWrapper(
      this,
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
			log.debug(">>> Entering getPackages()")
              // Packages that cannot be autolinked yet can be added manually here, for example:
              // add(MyReactNativePackage())
			log.debug("<<< Exiting getPackages()")
            }

          override fun getJSMainModuleName(): String = ".expo/.virtual-metro-entry"
		log.debug(">>> Entering getJSMainModuleName()")

          override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG
		log.debug(">>> Entering getUseDeveloperSupport()")

		log.debug("<<< Exiting getUseDeveloperSupport()")
          override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
      }
  )

  override val reactHost: ReactHost
    get() = ReactNativeHostWrapper.createReactHost(applicationContext, reactNativeHost)

  override fun onCreate() {
	log.debug(">>> Entering onCreate()")
    super.onCreate()
    DefaultNewArchitectureEntryPoint.releaseLevel = try {
	log.debug("onCreate(): DefaultNewArchitectureEntryPoint.releaseLevel → {}", DefaultNewArchitectureEntryPoint.releaseLevel)
      ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
    } catch (e: IllegalArgumentException) {
	log.error("Exception in onCreate(): {}", e.message, e)
      ReleaseLevel.STABLE
    }
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
	log.debug("<<< Exiting onCreate()")
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
	log.debug(">>> Entering onConfigurationChanged(newConfig={})", newConfig)
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
	log.debug("<<< Exiting onConfigurationChanged(newConfig={})", newConfig)
  }
}
