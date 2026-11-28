package com.spotifyclone.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import android.content.IntentFilter;
import android.net.wifi.p2p.WifiP2pConfig;
import android.net.wifi.p2p.WifiP2pDevice;
import android.net.wifi.p2p.WifiP2pDeviceList;
import android.net.wifi.p2p.WifiP2pInfo;
import android.net.wifi.p2p.WifiP2pManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "WifiDirect")
public class WifiDirectPlugin extends Plugin implements WifiP2pManager.ChannelListener {

    private WifiP2pManager manager;
    private WifiP2pManager.Channel channel;
    private List<WifiP2pDevice> peers = new ArrayList<>();
    private Socket socket;
    private ServerSocket serverSocket;
    private boolean isGroupOwner = false;
    private String groupOwnerAddress = null;

    @Override
    public void load() {
        super.load();
        manager = (WifiP2pManager) getContext().getSystemService(Context.WIFI_P2P_SERVICE);
        if (manager != null) {
            channel = manager.initialize(getContext(), getContext().getMainLooper(), this);
        }
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        String[] perms = new String[]{
            android.Manifest.permission.ACCESS_FINE_LOCATION,
            android.Manifest.permission.NEARBY_WIFI_DEVICES
        };
        getActivity().requestPermissions(perms, 2001);
        // Check after a delay
        new Thread(() -> {
            try { Thread.sleep(1000); } catch (InterruptedException e) {}
            boolean granted = ContextCompat.checkSelfPermission(getContext(),
                    android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    || ContextCompat.checkSelfPermission(getContext(),
                    android.Manifest.permission.NEARBY_WIFI_DEVICES) == PackageManager.PERMISSION_GRANTED;
            JSObject result = new JSObject();
            result.put("granted", granted);
            call.resolve(result);
        }).start();
    }

    @PluginMethod
    public void discoverPeers(PluginCall call) {
        if (manager == null || channel == null) {
            call.reject("WiFi Direct not available on this device");
            return;
        }

        // Check permissions first
        boolean hasPerm = ContextCompat.checkSelfPermission(getContext(),
                android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || ContextCompat.checkSelfPermission(getContext(),
                android.Manifest.permission.NEARBY_WIFI_DEVICES) == PackageManager.PERMISSION_GRANTED;

        if (!hasPerm) {
            call.reject("Permission required. Call requestPermissions first.");
            return;
        }

        manager.discoverPeers(channel, new WifiP2pManager.ActionListener() {
            @Override
            public void onSuccess() {
                // Request peer list
                manager.requestPeers(channel, new WifiP2pManager.PeerListListener() {
                    @Override
                    public void onPeersAvailable(WifiP2pDeviceList peerList) {
                        peers.clear();
                        peers.addAll(peerList.getDeviceList());
                        JSArray arr = new JSArray();
                        for (WifiP2pDevice d : peers) {
                            JSObject o = new JSObject();
                            o.put("name", d.deviceName);
                            o.put("address", d.deviceAddress);
                            o.put("status", d.status);
                            arr.put(o);
                        }
                        JSObject result = new JSObject();
                        result.put("peers", arr);
                        result.put("count", peers.size());
                        call.resolve(result);
                    }
                });
            }

            @Override
            public void onFailure(int reason) {
                call.reject("Peer discovery failed: " + reason);
            }
        });
    }

    @PluginMethod
    public void connect(PluginCall call) {
        String address = call.getString("address");
        if (address == null) { call.reject("Address required"); return; }

        WifiP2pConfig config = new WifiP2pConfig();
        config.deviceAddress = address;

        manager.connect(channel, config, new WifiP2pManager.ActionListener() {
            @Override
            public void onSuccess() {
                // Request connection info
                manager.requestConnectionInfo(channel, new WifiP2pManager.ConnectionInfoListener() {
                    @Override
                    public void onConnectionInfoAvailable(WifiP2pInfo info) {
                        isGroupOwner = info.isGroupOwner;
                        groupOwnerAddress = info.groupOwnerAddress.getHostAddress();

                        JSObject result = new JSObject();
                        result.put("connected", true);
                        result.put("isGroupOwner", isGroupOwner);
                        result.put("groupOwnerAddress", groupOwnerAddress);
                        call.resolve(result);

                        // Start socket communication
                        if (isGroupOwner) startServer();
                        else connectToServer(groupOwnerAddress);
                    }
                });
            }

            @Override
            public void onFailure(int reason) {
                call.reject("Connection failed: " + reason);
            }
        });
    }

    private void startServer() {
        new Thread(() -> {
            try {
                serverSocket = new ServerSocket(8888);
                socket = serverSocket.accept();
                startListening();
            } catch (IOException e) {
                e.printStackTrace();
            }
        }).start();
    }

    private void connectToServer(String address) {
        new Thread(() -> {
            try {
                socket = new Socket();
                socket.connect(new InetSocketAddress(address, 8888), 5000);
                startListening();
            } catch (IOException e) {
                e.printStackTrace();
            }
        }).start();
    }

    private void startListening() {
        new Thread(() -> {
            try {
                InputStream in = socket.getInputStream();
                byte[] buffer = new byte[1024];
                int bytesRead;
                while ((bytesRead = in.read(buffer)) != -1) {
                    String msg = new String(buffer, 0, bytesRead);
                    // Send to JS via notifyListeners
                    JSObject data = new JSObject();
                    data.put("message", msg);
                    notifyListeners("jamMessage", data);
                }
            } catch (IOException e) {
                e.printStackTrace();
            }
        }).start();
    }

    @PluginMethod
    public void sendMessage(PluginCall call) {
        String msg = call.getString("message");
        if (msg == null || socket == null) {
            call.reject("Not connected");
            return;
        }
        new Thread(() -> {
            try {
                OutputStream out = socket.getOutputStream();
                out.write(msg.getBytes());
                out.flush();
                call.resolve();
            } catch (IOException e) {
                call.reject("Send failed: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        try {
            if (socket != null) socket.close();
            if (serverSocket != null) serverSocket.close();
            socket = null;
            serverSocket = null;
        } catch (IOException e) {
            e.printStackTrace();
        }
        call.resolve();
    }

    @Override
    public void onChannelDisconnected() {
        // Re-initialize channel
        if (manager != null) {
            channel = manager.initialize(getContext(), getContext().getMainLooper(), this);
        }
    }
}
