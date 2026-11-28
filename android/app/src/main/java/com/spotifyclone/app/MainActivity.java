package com.spotifyclone.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        registerPlugin(MusicScannerPlugin.class);
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(WifiDirectPlugin.class);
        registerPlugin(AppInfoPlugin.class);
    }
}
