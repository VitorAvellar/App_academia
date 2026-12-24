package com.vitor.academia;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** Disparado pelo AlarmManager quando o descanso termina (mesmo com a tela bloqueada). */
public class RestAlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        final PendingResult pending = goAsync();
        RestTimerNotifier.showDone(context);

        Vibrator vib = context.getSystemService(Vibrator.class);
        if (vib != null && vib.hasVibrator()) {
            vib.vibrate(VibrationEffect.createWaveform(RestTimerNotifier.VIBRATION, -1));
        }

        // Som do APP no canal de MÍDIA (sai no fone de ouvido quando conectado),
        // e não o som de notificação. 3 bipes curtos.
        final ToneGenerator tone = new ToneGenerator(AudioManager.STREAM_MUSIC, 100);
        final Handler h = new Handler(Looper.getMainLooper());
        for (int i = 0; i < 3; i++) {
            h.postDelayed(() -> tone.startTone(ToneGenerator.TONE_PROP_BEEP, 250), i * 450L);
        }
        h.postDelayed(() -> {
            tone.release();
            pending.finish();
        }, 1800);
    }
}

