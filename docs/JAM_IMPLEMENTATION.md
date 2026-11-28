# Local Jam — Implementation Guide

The Jam feature is scaffolded in the UI. To make it fully functional, native work is needed.

## Offline Jam (nearby devices, no internet)

Uses **Wi-Fi Direct** (Android) to create a peer-to-peer network between devices.

### Native Android implementation needed:
1. Create a `JamPlugin` Capacitor plugin
2. Use `WifiP2pManager` to:
   - Discover peers (`discoverPeers`)
   - Connect to a peer (`connect`)
   - Create a group (leader becomes GO - Group Owner)
3. Open a `ServerSocket` on the leader, `Socket` on clients
4. Send JSON sync messages: `{ type: "play"|"pause"|"seek", trackId, position, timestamp }`
5. Encrypt with AES-256 (use Android Keystore for key generation)

### Permissions needed (AndroidManifest.xml):
```xml
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
<uses-permission android:name="android.permission.CHANGE_WIFI_STATE" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.NEARBY_WIFI_DEVICES" />
```

### Sync protocol:
- Leader broadcasts current playback state every 500ms
- Clients adjust playback position to match leader (within 100ms tolerance)
- When leader changes track, sends `{ type: "changeTrack", trackId }`
- Clients load and play the same track from their local library

## Online Jam (remote, via internet)

Uses **WebRTC** for peer-to-peer audio sync.

### Implementation needed:
1. Signaling server (WebSocket) to exchange SDP offers/answers
2. STUN/TURN servers for NAT traversal
3. DataChannel for sync messages (not audio — each device plays from own library)
4. Same sync protocol as offline

### Free signaling options:
- Firebase Realtime Database (free tier)
- Supabase Realtime
- Self-hosted WebSocket server

## Roles:
- **Leader**: Creates jam, controls playback, can promote members to admin
- **Admin**: Can control playback (play/pause/seek/skip)
- **Member**: Listens in sync, can request songs

## Security:
- All connections encrypted (TLS for online, WPA2 for Wi-Fi Direct)
- Jam codes expire after session ends
- Only invited peers can join (code-based access)
- No data stored on any server (peer-to-peer only)
