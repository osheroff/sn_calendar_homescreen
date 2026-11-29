package com.sn_calendar_homescreen

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class LockScreenBridgePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    if (name == LockScreenBridgeModule.NAME) {
      return LockScreenBridgeModule(reactContext)
    } else {
      return null
    }
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
              LockScreenBridgeModule.NAME to
                      ReactModuleInfo(
                              LockScreenBridgeModule.NAME,
                              LockScreenBridgeModule.NAME,
                              false, // canOverrideExistingModule
                              false, // needsEagerInit
                              false, // isCxxModule
                              true // isTurboModule
                      )
      )
    }
  }
}
