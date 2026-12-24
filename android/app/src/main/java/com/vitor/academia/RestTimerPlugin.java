package com.vitor.academia;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Ponte JS -> Android: `registerPlugin('RestTimer')` em src/lib/alarm.ts. */
@CapacitorPlugin(
    name = "RestTimer",
    permissions = { @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications") }
)
public class RestTimerPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        Long endsAt = call.getLong("endsAt");
        if (endsAt == null) {
            call.reject("endsAt obrigatório");
            return;
        }
        // Android 13+: pede permissão de notificação na primeira vez.
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "afterPermission");
            return;
        }
        RestTimerNotifier.start(getContext(), endsAt);
        call.resolve(new JSObject());
    }

    @PermissionCallback
    private void afterPermission(PluginCall call) {
        // Mesmo se negar, o alarme com vibração/som continua funcionando (sem a notificação).
        Long endsAt = call.getLong("endsAt");
        if (endsAt != null) RestTimerNotifier.start(getContext(), endsAt);
        call.resolve(new JSObject());
    }

    @PluginMethod
    public void stop(PluginCall call) {
        RestTimerNotifier.stop(getContext());
        call.resolve(new JSObject());
    }
}

