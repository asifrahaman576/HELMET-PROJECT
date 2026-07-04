package com.smarthelmet.rider;

import android.app.Application;
import android.util.Log;

// This class ensures the application context is available early and correctly.
// You must declare this class in your AndroidManifest.xml
public class MyApplication extends Application {
    private static final String TAG = "MyApplication";

    @Override
    public void onCreate() {
        super.onCreate();

        // This log confirms that your custom Application class is being loaded successfully.
        Log.d(TAG, "Application context initialized.");
    }
}