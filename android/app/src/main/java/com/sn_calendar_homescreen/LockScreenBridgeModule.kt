package com.sn_calendar_homescreen;

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactMethod
import com.sn_calendar_homescreen.NativeLockScreenBridgeSpec

import android.util.Log
import android.app.Activity

class LockScreenBridgeModule(reactContext: ReactApplicationContext) : NativeLockScreenBridgeSpec(reactContext) {
  val reactContext = reactContext
  companion object {
    const val NAME = "LockScreenBridge"
  }

  override fun setLockScreen(file: String, promise: Promise) {
    ReflectUtilities.setSystemProperties("xsys.eink.standby", "/sdcard/MyStyle/heart3.png");
    promise.resolve("hi")
  }

  @ReactMethod
  override fun currentActivity(): String? {
    return getCurrentActivity()?.toString()
  }
}