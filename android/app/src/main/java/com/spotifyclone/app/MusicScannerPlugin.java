package com.spotifyclone.app;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "MusicScanner",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_MEDIA_AUDIO }, alias = "audio"),
        @Permission(strings = { Manifest.permission.READ_EXTERNAL_STORAGE }, alias = "storage")
    }
)
public class MusicScannerPlugin extends Plugin {

    @PluginMethod
    public void scan(PluginCall call) {
        String alias = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) ? "audio" : "storage";
        if (ContextCompat.checkSelfPermission(getContext(), 
                (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) 
                    ? Manifest.permission.READ_MEDIA_AUDIO 
                    : Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            requestPermissionForAlias(alias, call, "permissionCallback");
            return;
        }
        doScan(call);
    }

    @PermissionCallback
    private void permissionCallback(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(),
                (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU)
                    ? Manifest.permission.READ_MEDIA_AUDIO
                    : Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED) {
            doScan(call);
        } else {
            call.reject("Permission denied");
        }
    }

    private void doScan(PluginCall call) {
        JSArray tracks = new JSArray();
        ContentResolver resolver = getContext().getContentResolver();
        Uri collection = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
                ? MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
                : MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;

        String[] projection = {
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.TITLE,
            MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.ALBUM,
            MediaStore.Audio.Media.DURATION,
            MediaStore.Audio.Media.SIZE,
            MediaStore.Audio.Media.MIME_TYPE
        };
        String selection = MediaStore.Audio.Media.IS_MUSIC + " != 0";
        String sortOrder = MediaStore.Audio.Media.TITLE + " ASC";

        try (Cursor cursor = resolver.query(collection, projection, selection, null, sortOrder)) {
            if (cursor != null) {
                int idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
                int titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
                int artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
                int albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM);
                int durCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION);
                int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE);

                while (cursor.moveToNext()) {
                    long id = cursor.getLong(idCol);
                    Uri trackUri = ContentUris.withAppendedId(collection, id);
                    JSObject track = new JSObject();
                    track.put("id", String.valueOf(id));
                    track.put("title", cursor.getString(titleCol));
                    track.put("artist", cursor.getString(artistCol));
                    track.put("album", cursor.getString(albumCol));
                    track.put("duration", cursor.getLong(durCol) / 1000);
                    track.put("size", cursor.getLong(sizeCol));
                    track.put("uri", trackUri.toString());
                    tracks.put(track);
                }
            }
        }

        JSObject result = new JSObject();
        result.put("tracks", tracks);
        call.resolve(result);
    }
}
