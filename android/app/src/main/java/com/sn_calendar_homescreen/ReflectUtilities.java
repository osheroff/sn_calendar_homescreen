package com.sn_calendar_homescreen;

import android.content.Context;
import android.util.Log;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/* JADX INFO: loaded from: classes2.dex */
public class ReflectUtilities {
    private static final String TAG = "ReflectUtilities";
    public static final Map<String, Method> sMethods = new ConcurrentHashMap();
    public static final Map<String, Constructor<?>> sConstructor = new ConcurrentHashMap();
    public static final Map<String, Field> sField = new ConcurrentHashMap();

    private ReflectUtilities() {
    }

    public static void setSystemProperties(Object... args) {
        try {
            Class.forName("android.os.SystemProperties").getMethod("set", new Class[]{String.class, String.class}).invoke(null, args);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
