package com.smarthelmet.rider.activities;

import android.Manifest;
import android.animation.AnimatorSet;
import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable; // Import ColorDrawable
import android.graphics.drawable.Drawable;     // Import Drawable
import android.graphics.drawable.GradientDrawable; // Import GradientDrawable
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.animation.Animation;
import android.view.animation.AnimationUtils;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.airbnb.lottie.LottieAnimationView;
import com.smarthelmet.rider.R;
import com.smarthelmet.rider.managers.FirebaseManager;
import com.smarthelmet.rider.services.CrashAlertService;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Set;
import java.util.UUID;

public class MainActivity extends AppCompatActivity {

    // UI Components
    private CardView batteryCard, statusCard, timeCard, headerCard;
    private TextView batteryPercent, statusText, statusSubtitle, rideTime;
    private ProgressBar batteryProgress;
    private ImageView statusIndicator;
    private View pulseRing;
    private CardView blindSpotLeft, blindSpotRight;
    private Button findHelmetBtn, connectBtn, settingsBtn;
    private LottieAnimationView helmetAnimation;

    // Bluetooth
    private static final UUID ESP32_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private static final String ESP32_NAME = "SmartHelmet";
    private BluetoothAdapter bluetoothAdapter;
    private BluetoothSocket bluetoothSocket;
    private OutputStream outputStream;
    private InputStream inputStream;
    private Thread connectionThread;
    private volatile boolean isConnected = false;
    private volatile boolean isRideMode = false;

    // Ride Timer
    private long rideStartTime = 0;
    private Handler timerHandler = new Handler(Looper.getMainLooper());
    private Runnable timerRunnable;

    // Permissions
    private static final int PERMISSION_REQUEST_CODE = 101;
    private static final String[] REQUIRED_PERMISSIONS = {
            Manifest.permission.BLUETOOTH_CONNECT,
            Manifest.permission.BLUETOOTH_SCAN,
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.SEND_SMS,
            Manifest.permission.CALL_PHONE,
            Manifest.permission.POST_NOTIFICATIONS
    };

    private FirebaseManager firebaseManager;
    private Handler mainHandler;
    private SharedPreferences prefs;

    private BroadcastReceiver serviceReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if ("CRASH_DETECTED".equals(intent.getAction())) {
                animateCrashDetection();
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        mainHandler = new Handler(Looper.getMainLooper());
        firebaseManager = new FirebaseManager();
        prefs = getSharedPreferences("SmartHelmetPrefs", MODE_PRIVATE);

        initializeViews();
        checkPermissions();
        setupClickListeners();
        startInitialAnimations();

        IntentFilter filter = new IntentFilter("CRASH_DETECTED");
        registerReceiver(serviceReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
    }

    private void initializeViews() {
        batteryCard = findViewById(R.id.battery_card);
        statusCard = findViewById(R.id.status_card);
        timeCard = findViewById(R.id.time_card);
        headerCard = findViewById(R.id.header_card);
        batteryPercent = findViewById(R.id.battery_percent);
        batteryProgress = findViewById(R.id.battery_progress);
        statusText = findViewById(R.id.status_text);
        statusSubtitle = findViewById(R.id.status_subtitle);
        statusIndicator = findViewById(R.id.status_indicator);
        pulseRing = findViewById(R.id.pulse_ring);
        rideTime = findViewById(R.id.ride_time);
        blindSpotLeft = findViewById(R.id.blind_spot_left);
        blindSpotRight = findViewById(R.id.blind_spot_right);
        findHelmetBtn = findViewById(R.id.find_helmet_btn);
        connectBtn = findViewById(R.id.connect_btn);
        settingsBtn = findViewById(R.id.settings_btn);
        helmetAnimation = findViewById(R.id.helmet_animation);

        updateConnectionStatus(false, false);
    }

    private void startInitialAnimations() {
        // Fade in header
        Animation fadeIn = AnimationUtils.loadAnimation(this, R.anim.fade_in);
        headerCard.startAnimation(fadeIn);

        // Slide up status card
        Animation slideUp = AnimationUtils.loadAnimation(this, R.anim.slide_up);
        slideUp.setStartOffset(200);
        statusCard.startAnimation(slideUp);

        // Animate battery and time cards
        Animation slideUp2 = AnimationUtils.loadAnimation(this, R.anim.slide_up);
        slideUp2.setStartOffset(400);
        batteryCard.startAnimation(slideUp2);
        timeCard.startAnimation(slideUp2);

        // Start pulse animation on status indicator
        startPulseAnimation();
    }

    private void startPulseAnimation() {
        Animation pulse = AnimationUtils.loadAnimation(this, R.anim.pulse);
        pulseRing.startAnimation(pulse);
    }

    private void setupClickListeners() {
        connectBtn.setOnClickListener(v -> {
            animateButtonClick(v);
            new Handler().postDelayed(() -> {
                if (isConnected) {
                    disconnectBluetooth();
                } else {
                    connectToBluetooth();
                }
            }, 100);
        });

        findHelmetBtn.setOnClickListener(v -> {
            animateButtonClick(v);
            new Handler().postDelayed(() -> {
                if (isConnected) {
                    sendBluetoothCommand("FIND_ME");
                    Toast.makeText(this, "Finding helmet...", Toast.LENGTH_SHORT).show();
                    animateFindHelmet();
                } else {
                    Toast.makeText(this, "Please connect helmet first", Toast.LENGTH_SHORT).show();
                }
            }, 100);
        });

        settingsBtn.setOnClickListener(v -> {
            animateButtonClick(v);
            new Handler().postDelayed(() -> {
                Intent intent = new Intent(MainActivity.this, SettingsActivity.class);
                startActivity(intent);
                overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out);
            }, 100);
        });
    }

    private void animateButtonClick(View view) {
        ObjectAnimator scaleX = ObjectAnimator.ofFloat(view, "scaleX", 1f, 0.94f, 1f);
        ObjectAnimator scaleY = ObjectAnimator.ofFloat(view, "scaleY", 1f, 0.94f, 1f);
        AnimatorSet animatorSet = new AnimatorSet();
        animatorSet.playTogether(scaleX, scaleY);
        animatorSet.setDuration(150);
        animatorSet.start();
    }

    private void animateFindHelmet() {
        // Shake the helmet icon
        Animation shake = AnimationUtils.loadAnimation(this, R.anim.shake);
        helmetAnimation.startAnimation(shake);
    }

    private void checkPermissions() {
        boolean allGranted = true;
        for (String permission : REQUIRED_PERMISSIONS) {
            if (ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED) {
                allGranted = false;
                break;
            }
        }

        if (!allGranted) {
            ActivityCompat.requestPermissions(this, REQUIRED_PERMISSIONS, PERMISSION_REQUEST_CODE);
        } else {
            initializeBluetooth();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERMISSION_REQUEST_CODE) {
            boolean allGranted = true;
            for (int result : grantResults) {
                if (result != PackageManager.PERMISSION_GRANTED) {
                    allGranted = false;
                    break;
                }
            }

            if (allGranted) {
                initializeBluetooth();
            } else {
                new AlertDialog.Builder(this)
                        .setTitle("Permissions Required")
                        .setMessage("This app requires all permissions to function properly")
                        .setPositiveButton("Grant", (d, w) -> checkPermissions())
                        .setNegativeButton("Exit", (d, w) -> finish())
                        .setCancelable(false)
                        .show();
            }
        }
    }

    private void initializeBluetooth() {
        bluetoothAdapter = BluetoothAdapter.getDefaultAdapter();
        if (bluetoothAdapter == null) {
            Toast.makeText(this, "Bluetooth not supported", Toast.LENGTH_LONG).show();
            connectBtn.setEnabled(false);
            return;
        }

        if (!bluetoothAdapter.isEnabled()) {
            Toast.makeText(this, "Please enable Bluetooth", Toast.LENGTH_SHORT).show();
        }
    }

    private void connectToBluetooth() {
        if (ActivityCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
            return;
        }

        Set<BluetoothDevice> pairedDevices = bluetoothAdapter.getBondedDevices();
        BluetoothDevice esp32Device = null;

        for (BluetoothDevice device : pairedDevices) {
            if (device.getName() != null && device.getName().contains(ESP32_NAME)) {
                esp32Device = device;
                break;
            }
        }

        if (esp32Device == null) {
            Toast.makeText(this, "Smart Helmet not found. Please pair in Bluetooth settings.", Toast.LENGTH_LONG).show();
            return;
        }

        final BluetoothDevice device = esp32Device;
        connectBtn.setEnabled(false);
        connectBtn.setText("Connecting...");
        animateConnecting();

        connectionThread = new Thread(() -> {
            try {
                bluetoothSocket = device.createRfcommSocketToServiceRecord(ESP32_UUID);
                bluetoothSocket.connect();
                outputStream = bluetoothSocket.getOutputStream();
                inputStream = bluetoothSocket.getInputStream();

                isConnected = true;

                mainHandler.post(() -> {
                    updateConnectionStatus(true, false);
                    Toast.makeText(this, "Helmet Connected", Toast.LENGTH_SHORT).show();
                    animateConnectionSuccess();
                    startCrashAlertService();
                });

                listenForData();

            } catch (IOException e) {
                mainHandler.post(() -> {
                    Toast.makeText(this, "Connection Failed: " + e.getMessage(), Toast.LENGTH_SHORT).show();
                    connectBtn.setEnabled(true);
                    connectBtn.setText("Connect Helmet");
                });
            }
        });
        connectionThread.start();
    }

    private void animateConnecting() {
        Animation rotate = AnimationUtils.loadAnimation(this, R.anim.rotate_fade);
        statusIndicator.startAnimation(rotate);
    }

    private void animateConnectionSuccess() {
        statusIndicator.clearAnimation();
        Animation bounceIn = AnimationUtils.loadAnimation(this, R.anim.bounce_in);
        statusCard.startAnimation(bounceIn);
    }

    private void listenForData() {
        byte[] buffer = new byte[1024];
        int bytes;

        while (isConnected) {
            try {
                bytes = inputStream.read(buffer);
                String data = new String(buffer, 0, bytes).trim();
                parseIncomingData(data);
            } catch (IOException e) {
                if (isConnected) {
                    mainHandler.post(() -> {
                        Toast.makeText(this, "Connection Lost", Toast.LENGTH_SHORT).show();
                        disconnectBluetooth();
                    });
                }
                break;
            }
        }
    }

    private void parseIncomingData(String data) {
        mainHandler.post(() -> {
            if (data.startsWith("BAT:")) {
                int battery = Integer.parseInt(data.substring(4));
                updateBatteryUI(battery);
            }
            else if (data.equals("CRASH")) {
                handleCrashDetected();
            }
            else if (data.equals("CLIP:ON")) {
                handleClipOn();
            }
            else if (data.equals("CLIP:OFF")) {
                handleClipOff();
            }
            else if (data.equals("WARN:L")) {
                showBlindSpotWarning(true);
            }
            else if (data.equals("WARN:R")) {
                showBlindSpotWarning(false);
            }
        });
    }

    private void updateBatteryUI(int percent) {
        // Animate battery percentage
        ValueAnimator animator = ValueAnimator.ofInt(batteryProgress.getProgress(), percent);
        animator.setDuration(800);
        animator.addUpdateListener(animation -> {
            int value = (int) animation.getAnimatedValue();
            batteryProgress.setProgress(value);
            batteryPercent.setText(value + "%");
        });
        animator.start();

        if (percent < 20) {
            animateCardColor(batteryCard, Color.parseColor("#FF5252"));
            Toast.makeText(this, "⚠️ Low Battery: " + percent + "%", Toast.LENGTH_LONG).show();
        } else if (percent < 50) {
            animateCardColor(batteryCard, Color.parseColor("#FFA726"));
        } else {
            animateCardColor(batteryCard, Color.parseColor("#1E1E1E"));
        }
    }

    private void animateCardColor(CardView card, int targetColor) {
        int startColor = card.getCardBackgroundColor().getDefaultColor();
        ValueAnimator colorAnimation = ValueAnimator.ofArgb(startColor, targetColor);
        colorAnimation.setDuration(500);
        colorAnimation.addUpdateListener(animator -> card.setCardBackgroundColor((int) animator.getAnimatedValue()));
        colorAnimation.start();
    }

    private void handleCrashDetected() {
        Intent crashIntent = new Intent(this, CrashAlertService.class);
        crashIntent.setAction("CRASH_DETECTED");
        startService(crashIntent);

        animateCrashDetection();
    }

    private void animateCrashDetection() {
        // Vibrate-like shake animation
        Animation shake = AnimationUtils.loadAnimation(this, R.anim.shake);
        findViewById(android.R.id.content).startAnimation(shake);
        Toast.makeText(this, "🚨 CRASH DETECTED!", Toast.LENGTH_LONG).show();
    }

    private void handleClipOn() {
        isRideMode = true;
        prefs.edit().putBoolean("ride_mode", true).apply();
        updateConnectionStatus(true, true);

        // Start ride timer
        rideStartTime = System.currentTimeMillis();
        startRideTimer();

        Toast.makeText(this, "Ride Mode Activated 🏍️", Toast.LENGTH_SHORT).show();
        firebaseManager.postMedicalIDNotification(this);

        // Animate status change
        Animation bounceIn = AnimationUtils.loadAnimation(this, R.anim.bounce_in);
        statusCard.startAnimation(bounceIn);
    }

    private void handleClipOff() {
        isRideMode = false;
        prefs.edit().putBoolean("ride_mode", false).apply();
        updateConnectionStatus(true, false);

        // Stop ride timer
        stopRideTimer();

        Toast.makeText(this, "Ride Mode Deactivated", Toast.LENGTH_SHORT).show();
    }

    private void startRideTimer() {
        timerRunnable = new Runnable() {
            @Override
            public void run() {
                long elapsedTime = System.currentTimeMillis() - rideStartTime;
                int seconds = (int) (elapsedTime / 1000);
                int minutes = seconds / 60;
                seconds = seconds % 60;
                rideTime.setText(String.format("%02d:%02d", minutes, seconds));
                timerHandler.postDelayed(this, 1000);
            }
        };
        timerHandler.post(timerRunnable);
    }

    private void stopRideTimer() {
        if (timerRunnable != null) {
            timerHandler.removeCallbacks(timerRunnable);
        }
        rideTime.setText("00:00");
    }

    private void showBlindSpotWarning(boolean isLeft) {
        CardView indicator = isLeft ? blindSpotLeft : blindSpotRight;

        // Show with bounce animation
        indicator.setVisibility(View.VISIBLE);
        Animation bounceIn = AnimationUtils.loadAnimation(this, R.anim.bounce_in);
        indicator.startAnimation(bounceIn);

        // Pulse effect
        ObjectAnimator scaleX = ObjectAnimator.ofFloat(indicator, "scaleX", 1f, 1.1f, 1f);
        ObjectAnimator scaleY = ObjectAnimator.ofFloat(indicator, "scaleY", 1f, 1.1f, 1f);
        AnimatorSet animatorSet = new AnimatorSet();
        animatorSet.playTogether(scaleX, scaleY);
        animatorSet.setDuration(300);
        animatorSet.start();

        // Hide after 3 seconds
        new Handler().postDelayed(() -> {
            indicator.setVisibility(View.GONE);
        }, 3000);
    }

    private void updateConnectionStatus(boolean connected, boolean riding) {
        isConnected = connected;
        isRideMode = riding;

        if (riding) {
            statusText.setText("RIDE MODE");
            statusSubtitle.setText("Stay safe on the road");
            animateIndicatorColor(Color.parseColor("#4CAF50"));
            animateCardColor(statusCard, Color.parseColor("#1B5E20"));
            connectBtn.setText("Connected");
        } else if (connected) {
            statusText.setText("CONNECTED");
            statusSubtitle.setText("Helmet ready");
            animateIndicatorColor(Color.parseColor("#2196F3"));
            animateCardColor(statusCard, Color.parseColor("#1A1A2E"));
            connectBtn.setText("Disconnect");
        } else {
            statusText.setText("DISCONNECTED");
            statusSubtitle.setText("Ready to connect");
            animateIndicatorColor(Color.parseColor("#F44336"));
            animateCardColor(statusCard, Color.parseColor("#1A1A2E"));
            connectBtn.setText("Connect Helmet");
        }

        connectBtn.setEnabled(true);
        findHelmetBtn.setEnabled(connected);

        // Animate button states
        ObjectAnimator alpha = ObjectAnimator.ofFloat(findHelmetBtn, "alpha", connected ? 1f : 0.5f);
        alpha.setDuration(300);
        alpha.start();
    }

    private void animateIndicatorColor(int targetColor) {
        // Safely retrieve the initial color by checking the drawable type
        Drawable background = statusIndicator.getBackground();
        int startColor;

        if (background instanceof ColorDrawable) {
            // If it's already a ColorDrawable (from previous calls), get its color
            startColor = ((ColorDrawable) background).getColor();
        } else if (background instanceof GradientDrawable) {
            // If it's a GradientDrawable (from XML), use the default DISCONNECTED color
            startColor = Color.parseColor("#F44336");
        } else {
            // Fallback for any other drawable type
            startColor = Color.GRAY;
        }

        // Animate from start color to target color
        ValueAnimator colorAnimation = ValueAnimator.ofArgb(startColor, targetColor);
        colorAnimation.setDuration(500);
        
        // Use setBackgroundColor() which guarantees the next background will be a ColorDrawable
        colorAnimation.addUpdateListener(animator ->
                statusIndicator.setBackgroundColor((int) animator.getAnimatedValue())
        );
        colorAnimation.start();
    }

    private void sendBluetoothCommand(String command) {
        if (outputStream != null && isConnected) {
            new Thread(() -> {
                try {
                    outputStream.write((command + "\n").getBytes());
                    outputStream.flush();
                } catch (IOException e) {
                    mainHandler.post(() -> Toast.makeText(this, "Send Failed", Toast.LENGTH_SHORT).show());
                }
            }).start();
        }
    }

    private void startCrashAlertService() {
        Intent serviceIntent = new Intent(this, CrashAlertService.class);
        serviceIntent.setAction("START_MONITORING");
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent);
        } else {
            startService(serviceIntent);
        }
    }

    private void disconnectBluetooth() {
        isConnected = false;
        isRideMode = false;
        prefs.edit().putBoolean("ride_mode", false).apply();
        stopRideTimer();

        try {
            if (inputStream != null) inputStream.close();
            if (outputStream != null) outputStream.close();
            if (bluetoothSocket != null) bluetoothSocket.close();
        } catch (IOException e) {
            e.printStackTrace();
        }

        updateConnectionStatus(false, false);

        Intent serviceIntent = new Intent(this, CrashAlertService.class);
        stopService(serviceIntent);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        disconnectBluetooth();
        timerHandler.removeCallbacksAndMessages(null);
        unregisterReceiver(serviceReceiver);
    }
}