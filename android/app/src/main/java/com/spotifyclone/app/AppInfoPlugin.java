package com.spotifyclone.app;

import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppInfo")
public class AppInfoPlugin extends Plugin {

    @PluginMethod
    public void getVersion(PluginCall call) {
        try {
            PackageInfo pInfo = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            JSObject result = new JSObject();
            result.put("version", pInfo.versionName);
            result.put("versionCode", pInfo.versionCode);
            result.put("packageName", getContext().getPackageName());
            call.resolve(result);
        } catch (PackageManager.NameNotFoundException e) {
            call.reject("Could not get version: " + e.getMessage());
        }
    }
}
