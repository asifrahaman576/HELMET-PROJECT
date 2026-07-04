package com.smarthelmet.rider.services;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.location.Location;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.CountDownTimer;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.telephony.SmsManager;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.Nullable;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;

import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationServices;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.DataSnapshot;
import com.google.firebase.database.DatabaseError;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.database.ValueEventListener;
import com.smarthelmet.rider.R;
import com.smarthelmet.rider.activities.MainActivity;
import com.smarthelmet.rider.models.UserProfile;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class CrashAlertService extends Service {

    private static final String CHANNEL_ID = "CrashAlertChannel";
    private static final int NOTIFICATION_ID = 1001;

    private FusedLocationProviderClient fusedLocationClient;
    private TextToSpeech tts;
    private MediaPlayer alarmPlayer;
    private WindowManager windowManager;
    private View crashOverlay;
    private CountDownTimer crashTimer;
    private boolean isCrashProtocolActive = false;
    private Location currentLocation;
    private UserProfile userProfile;

    private DatabaseReference userRef;
    private String userId;

    private Handler mainHandler;

    @Override
    public void onCreate() {
        super.onCreate();

        mainHandler = new Handler(Looper.getMainLooper());
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this);
        userId = FirebaseAuth.getInstance().getCurrentUser().getUid();
        userRef = FirebaseDatabase.getInstance().getReference("users").child(userId);

        createNotificationChannel();
        loadUserProfile();
        initializeTTS();
        startForeground(NOTIFICATION_ID, createForegroundNotification());
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "CRASH_DETECTED".equals(intent.getAction())) {
            if (!isCrashProtocolActive) {
                startCrashProtocol();
            }
        }
        return START_STICKY;
    }

    private void loadUserProfile() {
        userRef.child("profile").addListenerForSingleValueEvent(new ValueEventListener() {
            @Override
            public void onDataChange(DataSnapshot snapshot) {
                if (snapshot.exists()) {
                    userProfile = snapshot.getValue(UserProfile.class);
                }
            }

            @Override
            public void onCancelled(DatabaseError error) {
                // Handle error
            }
        });
    }

    private void startCrashProtocol() {
        isCrashProtocolActive = true;

        // Send broadcast to MainActivity
        Intent broadcast = new Intent("CRASH_DETECTED");
        sendBroadcast(broadcast);

        // Stage 1: 0-10s - Alarm with Cancel Option
        showCrashOverlay();
        playAlarmSound();

        crashTimer = new CountDownTimer(30000, 1000) {
            int stage = 1;

            @Override
            public void onTick(long millisUntilFinished) {
                long secondsRemaining = millisUntilFinished / 1000;

                if (secondsRemaining > 20 && stage == 1) {
                    // Stage 1: 0-10s
                    updateOverlayText("CRASH DETECTED!\n\nSlide to Cancel\n\n" + secondsRemaining + "s");
                }
                else if (secondsRemaining > 10 && secondsRemaining <= 20 && stage == 1) {
                    // Stage 2: 10-20s - Fetch Location
                    stage = 2;
                    updateOverlayText("Fetching Location...\n\n" + secondsRemaining + "s");
                    speakText("Preparing location");
                    fetchLocation();
                }
                else if (secondsRemaining <= 10 && stage == 2) {
                    // Stage 3: 20-30s - Contact Family
                    stage = 3;
                    updateOverlayText("Contacting Emergency...\n\n" + secondsRemaining + "s");
                    sendEmergencyMessages();
                }
            }

            @Override
            public void onFinish() {
                // Stage 4: 30s+ - Call Ambulance
                updateOverlayText("Calling Ambulance...");
                callAmbulance();

                mainHandler.postDelayed(() -> {
                    stopCrashProtocol();
                }, 5000);
            }
        }.start();
    }

    private void showCrashOverlay() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                !android.provider.Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Overlay permission required", Toast.LENGTH_SHORT).show();
            return;
        }

        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);

        LayoutInflater inflater = (LayoutInflater) getSystemService(LAYOUT_INFLATER_SERVICE);
        crashOverlay = inflater.inflate(R.layout.crash_overlay, null);

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ?
                        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY :
                        WindowManager.LayoutParams.TYPE_PHONE,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
                        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
                PixelFormat.TRANSLUCENT
        );

        params.gravity = Gravity.CENTER;

        Button cancelButton = crashOverlay.findViewById(R.id.cancel_button);
        cancelButton.setOnTouchListener(new View.OnTouchListener() {
            float startX = 0;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        startX = event.getX();
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float deltaX = event.getX() - startX;
                        if (deltaX > 300) {
                            cancelCrashProtocol();
                            return true;
                        }
                        break;
                }
                return false;
            }
        });

        try {
            windowManager.addView(crashOverlay, params);
        } catch (Exception e) {
            Toast.makeText(this, "Unable to show crash alert", Toast.LENGTH_SHORT).show();
        }
    }

    private void updateOverlayText(String text) {
        if (crashOverlay != null) {
            TextView textView = crashOverlay.findViewById(R.id.crash_text);
            mainHandler.post(() -> textView.setText(text));
        }
    }

    private void playAlarmSound() {
        try {
            Uri alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            alarmPlayer = MediaPlayer.create(this, alarmUri);
            alarmPlayer.setLooping(true);
            alarmPlayer.setAudioStreamType(AudioManager.STREAM_ALARM);
            alarmPlayer.start();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void fetchLocation() {
        if (ActivityCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED) {
            useLastKnownLocation();
            return;
        }

        fusedLocationClient.getLastLocation().addOnSuccessListener(location -> {
            if (location != null) {
                currentLocation = location;
            } else {
                useLastKnownLocation();
            }
        }).addOnFailureListener(e -> useLastKnownLocation());
    }

    private void useLastKnownLocation() {
        // Fallback: Use last known or default location
        currentLocation = new Location("default");
        currentLocation.setLatitude(0.0); // Replace with app's last saved location if available
        currentLocation.setLongitude(0.0);
        Toast.makeText(this, "Using approximate location", Toast.LENGTH_SHORT).show();
    }

    private void sendEmergencyMessages() {
        if (userProfile == null) {
            Toast.makeText(this, "Profile not loaded", Toast.LENGTH_SHORT).show();
            return;
        }

        String locationUrl = currentLocation != null ?
                "https://maps.google.com/?q=" + currentLocation.getLatitude() + "," + currentLocation.getLongitude() :
                "Location unavailable";

        String message = "🚨 EMERGENCY ALERT 🚨\n" +
                userProfile.getName() + " has been in an accident!\n" +
                "Blood Group: " + userProfile.getBloodGroup() + "\n" +
                "Location: " + locationUrl + "\n" +
                "Time: " + new SimpleDateFormat("hh:mm a", Locale.getDefault()).format(new Date());

        // Send SMS to emergency contacts
        sendSMS(userProfile.getEmergencyContact1(), message);
        if (userProfile.getEmergencyContact2() != null && !userProfile.getEmergencyContact2().isEmpty()) {
            sendSMS(userProfile.getEmergencyContact2(), message);
        }

        // Save crash log to Firebase
        saveCrashLog();

        // Call primary contact after 2 seconds
        mainHandler.postDelayed(() -> makePhoneCall(userProfile.getEmergencyContact1()), 2000);
    }

    private void sendSMS(String phoneNumber, String message) {
        try {
            SmsManager smsManager = SmsManager.getDefault();
            smsManager.sendTextMessage(phoneNumber, null, message, null, null);
            Toast.makeText(this, "Emergency SMS sent", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "SMS Failed: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }

    private void makePhoneCall(String phoneNumber) {
        try {
            Intent callIntent = new Intent(Intent.ACTION_CALL);
            callIntent.setData(Uri.parse("tel:" + phoneNumber));
            callIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(callIntent);

            // Enable speakerphone after 2 seconds
            mainHandler.postDelayed(() -> {
                AudioManager audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
                audioManager.setMode(AudioManager.MODE_IN_CALL);
                audioManager.setSpeakerphoneOn(true);
            }, 2000);

        } catch (Exception e) {
            Toast.makeText(this, "Call Failed", Toast.LENGTH_SHORT).show();
        }
    }

    private void callAmbulance() {
        DatabaseReference ambulanceRef = FirebaseDatabase.getInstance().getReference("ambulances");

        // Try user-added ambulances first
        ambulanceRef.child("user_added").limitToFirst(1).addListenerForSingleValueEvent(new ValueEventListener() {
            @Override
            public void onDataChange(DataSnapshot snapshot) {
                if (snapshot.exists()) {
                    for (DataSnapshot child : snapshot.getChildren()) {
                        String number = child.getValue(String.class);
                        makePhoneCall(number);
                        return;
                    }
                } else {
                    // Fallback to default emergency number
                    makePhoneCall("108"); // India Emergency
                }
            }

            @Override
            public void onCancelled(DatabaseError error) {
                makePhoneCall("108");
            }
        });
    }

    private void saveCrashLog() {
        String timestamp = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(new Date());
        String location = currentLocation != null ?
                currentLocation.getLatitude() + "," + currentLocation.getLongitude() : "Unknown";

        DatabaseReference logsRef = userRef.child("logs").push();
        logsRef.child("date").setValue(timestamp);
        logsRef.child("location").setValue(location);
        logsRef.child("gForce").setValue("N/A"); // Can be added if ESP32 sends accelerometer data
    }

    private void cancelCrashProtocol() {
        Toast.makeText(this, "Crash alert cancelled", Toast.LENGTH_SHORT).show();
        stopCrashProtocol();
    }

    private void stopCrashProtocol() {
        if (crashTimer != null) {
            crashTimer.cancel();
        }

        if (alarmPlayer != null && alarmPlayer.isPlaying()) {
            alarmPlayer.stop();
            alarmPlayer.release();
        }

        if (crashOverlay != null && windowManager != null) {
            try {
                windowManager.removeView(crashOverlay);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }

        isCrashProtocolActive = false;
    }

    private void initializeTTS() {
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(Locale.US);
            }
        });
    }

    private void speakText(String text) {
        if (tts != null) {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, null);
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Crash Alert Service",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Monitors for crash detection");
            channel.enableLights(true);
            channel.setLightColor(Color.RED);

            NotificationManager manager = getSystemService(NotificationManager.class);
            manager.createNotificationChannel(channel);
        }
    }

    private Notification createForegroundNotification() {
        Intent intent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                this, 0, intent, PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Smart Helmet Active")
                .setContentText("Crash detection monitoring")
                .setSmallIcon(R.drawable.ic_helmet)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .build();
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        stopCrashProtocol();
        if (tts != null) {
            tts.shutdown();
        }
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}