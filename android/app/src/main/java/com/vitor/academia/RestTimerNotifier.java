package com.vitor.academia;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;

/**
 * Lógica nativa do descanso:
 *  - notificação fixa com CONTAGEM REGRESSIVA feita pelo próprio Android (cronômetro da
 *    notificação), por isso continua andando com a tela bloqueada;
 *  - um alarme (AlarmManager) que dispara no fim e avisa com vibração e som do app.
 */
public class RestTimerNotifier {

    static final String CHANNEL_ONGOING = "rest_ongoing";
    static final String CHANNEL_DONE = "rest_done";
    static final int ID_ONGOING = 4101;
    static final int ID_DONE = 4102;
    static final long[] VIBRATION = new long[] {0, 300, 150, 300, 150, 300};

    private static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);

        NotificationChannel ongoing = new NotificationChannel(
            CHANNEL_ONGOING, "Descanso em andamento", NotificationManager.IMPORTANCE_LOW);
        ongoing.setSound(null, null);
        ongoing.enableVibration(false);
        nm.createNotificationChannel(ongoing);

        // Sem som de notificação: o som é tocado pelo app (canal de mídia).
        NotificationChannel done = new NotificationChannel(
            CHANNEL_DONE, "Descanso terminou", NotificationManager.IMPORTANCE_HIGH);
        done.setSound(null, null);
        done.enableVibration(true);
        done.setVibrationPattern(VIBRATION);
        nm.createNotificationChannel(done);
    }

    private static PendingIntent openAppIntent(Context ctx) {
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent alarmIntent(Context ctx) {
        Intent i = new Intent(ctx, RestAlarmReceiver.class);
        return PendingIntent.getBroadcast(ctx, 1, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static boolean canNotify(Context ctx) {
        if (Build.VERSION.SDK_INT >= 33) {
            return ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                == android.content.pm.PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    public static void start(Context ctx, long endsAtMs) {
        stop(ctx);
        ensureChannels(ctx);

        if (canNotify(ctx)) {
            NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL_ONGOING)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle("Descanso")
                .setContentText("Tempo restante para a próxima série")
                .setWhen(endsAtMs)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setCategory(NotificationCompat.CATEGORY_PROGRESS)
                .setContentIntent(openAppIntent(ctx));
            ctx.getSystemService(NotificationManager.class).notify(ID_ONGOING, b.build());
        }

        AlarmManager am = ctx.getSystemService(AlarmManager.class);
        PendingIntent pi = alarmIntent(ctx);
        boolean exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
        if (exact) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAtMs, pi);
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAtMs, pi);
        }
    }

    public static void stop(Context ctx) {
        AlarmManager am = ctx.getSystemService(AlarmManager.class);
        am.cancel(alarmIntent(ctx));
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        nm.cancel(ID_ONGOING);
        nm.cancel(ID_DONE);
    }

    static void showDone(Context ctx) {
        ensureChannels(ctx);
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        nm.cancel(ID_ONGOING);
        if (!canNotify(ctx)) return;
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL_DONE)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("Descanso terminou!")
            .setContentText("Hora da próxima série 💪")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVibrate(VIBRATION)
            .setAutoCancel(true)
            .setTimeoutAfter(60000)
            .setContentIntent(openAppIntent(ctx));
        nm.notify(ID_DONE, b.build());
    }
}

