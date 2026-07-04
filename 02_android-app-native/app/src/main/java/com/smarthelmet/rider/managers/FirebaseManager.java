package com.smarthelmet.rider.managers;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.graphics.Color;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.DataSnapshot;
import com.google.firebase.database.DatabaseError;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.database.ValueEventListener;
import com.smarthelmet.rider.R;
import com.smarthelmet.rider.models.CrashLog;
import com.smarthelmet.rider.models.UserProfile;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class FirebaseManager {

    private DatabaseReference databaseRef;
    private static final String MEDICAL_CHANNEL_ID = "MedicalIDChannel";

    public FirebaseManager() {
        // FIX: Specify the exact database URL during initialization
        // to prevent the 'Database lives in a different region' warning.
        databaseRef = FirebaseDatabase.getInstance("https://helme-t15b45-default-rtdb.asia-southeast1.firebasedatabase.app").getReference();
    }

    // NEW HELPER METHOD: To get the current user ID dynamically
    private String getUserId() {
        return FirebaseAuth.getInstance().getCurrentUser() != null ? FirebaseAuth.getInstance().getCurrentUser().getUid() : null;
    }

    // User Profile Operations
    public void saveUserProfile(UserProfile profile, OnCompleteListener listener) {
        String userId = getUserId(); // FIX: Get UID dynamically here

        if (userId == null) {
            listener.onError("User not authenticated");
            return;
        }

        databaseRef.child("users").child(userId).child("profile")
                .setValue(profile)
                .addOnSuccessListener(aVoid -> listener.onSuccess())
                .addOnFailureListener(e -> listener.onError(e.getMessage()));
    }

    public void getUserProfile(OnDataListener<UserProfile> listener) {
        String userId = getUserId(); // FIX: Get UID dynamically here

        if (userId == null) {
            listener.onError("User not authenticated");
            return;
        }

        databaseRef.child("users").child(userId).child("profile")
                .addListenerForSingleValueEvent(new ValueEventListener() {
                    @Override
                    public void onDataChange(DataSnapshot snapshot) {
                        if (snapshot.exists()) {
                            UserProfile profile = snapshot.getValue(UserProfile.class);
                            listener.onDataReceived(profile);
                        } else {
                            listener.onError("Profile not found");
                        }
                    }

                    @Override
                    public void onCancelled(DatabaseError error) {
                        listener.onError(error.getMessage());
                    }
                });
    }

    // Crash Log Operations
    public void saveCrashLog(String location, String gForce, OnCompleteListener listener) {
        String userId = getUserId(); // FIX: Get UID dynamically here

        if (userId == null) {
            listener.onError("User not authenticated");
            return;
        }

        String timestamp = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault())
                .format(new Date());

        CrashLog log = new CrashLog(timestamp, location, gForce);

        databaseRef.child("users").child(userId).child("logs").push()
                .setValue(log)
                .addOnSuccessListener(aVoid -> listener.onSuccess())
                .addOnFailureListener(e -> listener.onError(e.getMessage()));
    }

    public void getCrashLogs(OnDataListener<List<CrashLog>> listener) {
        String userId = getUserId(); // FIX: Get UID dynamically here

        if (userId == null) {
            listener.onError("User not authenticated");
            return;
        }

        databaseRef.child("users").child(userId).child("logs")
                .addListenerForSingleValueEvent(new ValueEventListener() {
                    @Override
                    public void onDataChange(DataSnapshot snapshot) {
                        List<CrashLog> logs = new ArrayList<>();
                        for (DataSnapshot child : snapshot.getChildren()) {
                            CrashLog log = child.getValue(CrashLog.class);
                            if (log != null) {
                                logs.add(log);
                            }
                        }
                        listener.onDataReceived(logs);
                    }

                    @Override
                    public void onCancelled(DatabaseError error) {
                        listener.onError(error.getMessage());
                    }
                });
    }

    // Ambulance Operations
    public void addUserAmbulance(String number, OnCompleteListener listener) {
        String userId = getUserId(); // FIX: Get UID dynamically here

        if (userId == null) {
            listener.onError("User not authenticated");
            return;
        }

        databaseRef.child("ambulances").child("user_added").child(userId)
                .push().setValue(number)
                .addOnSuccessListener(aVoid -> listener.onSuccess())
                .addOnFailureListener(e -> listener.onError(e.getMessage()));
    }

    public void getUserAmbulances(OnDataListener<List<String>> listener) {
        String userId = getUserId(); // FIX: Get UID dynamically here

        if (userId == null) {
            listener.onError("User not authenticated");
            return;
        }

        databaseRef.child("ambulances").child("user_added").child(userId)
                .addListenerForSingleValueEvent(new ValueEventListener() {
                    @Override
                    public void onDataChange(DataSnapshot snapshot) {
                        List<String> numbers = new ArrayList<>();
                        for (DataSnapshot child : snapshot.getChildren()) {
                            String number = child.getValue(String.class);
                            if (number != null) {
                                numbers.add(number);
                            }
                        }
                        listener.onDataReceived(numbers);
                    }

                    @Override
                    public void onCancelled(DatabaseError error) {
                        listener.onError(error.getMessage());
                    }
                });
    }

    public void getGlobalAmbulances(OnDataListener<List<String>> listener) {
        databaseRef.child("ambulances").child("global")
                .addListenerForSingleValueEvent(new ValueEventListener() {
                    @Override
                    public void onDataChange(DataSnapshot snapshot) {
                        List<String> numbers = new ArrayList<>();
                        for (DataSnapshot child : snapshot.getChildren()) {
                            String number = child.getValue(String.class);
                            if (number != null) {
                                numbers.add(number);
                            }
                        }
                        listener.onDataReceived(numbers);
                    }

                    @Override
                    public void onCancelled(DatabaseError error) {
                        listener.onError(error.getMessage());
                    }
                });
    }

    public void getNearestAmbulance(OnDataListener<String> listener) {
        // First try user-added ambulances
        getUserAmbulances(new OnDataListener<List<String>>() {
            @Override
            public void onDataReceived(List<String> data) {
                if (!data.isEmpty()) {
                    listener.onDataReceived(data.get(0));
                } else {
                    // Fallback to global ambulances
                    getGlobalAmbulances(new OnDataListener<List<String>>() {
                        @Override
                        public void onDataReceived(List<String> globalData) {
                            if (!globalData.isEmpty()) {
                                listener.onDataReceived(globalData.get(0));
                            } else {
                                listener.onDataReceived("108"); // Default emergency number
                            }
                        }

                        @Override
                        public void onError(String error) {
                            listener.onDataReceived("108");
                        }
                    });
                }
            }

            @Override
            public void onError(String error) {
                listener.onDataReceived("108");
            }
        });
    }

    // Medical ID Notification
    public void postMedicalIDNotification(Context context) {
        getUserProfile(new OnDataListener<UserProfile>() {
            @Override
            public void onDataReceived(UserProfile profile) {
                createMedicalIDChannel(context);

                NotificationManager notificationManager =
                        (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

                NotificationCompat.Builder builder = new NotificationCompat.Builder(context, MEDICAL_CHANNEL_ID)
                        .setSmallIcon(R.drawable.ic_medical)
                        .setContentTitle("Medical ID - Smart Helmet")
                        .setContentText("Rider: " + profile.getName())
                        .setStyle(new NotificationCompat.BigTextStyle()
                                .bigText("Rider: " + profile.getName() + "\n" +
                                        "Blood Group: " + profile.getBloodGroup() + "\n" +
                                        "Emergency Contact: " + profile.getEmergencyContact1() + "\n" +
                                        "Bike Number: " + profile.getBikeNumber()))
                        .setPriority(NotificationCompat.PRIORITY_MAX)
                        .setOngoing(true)
                        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC);

                notificationManager.notify(9999, builder.build());
            }

            @Override
            public void onError(String error) {
                // Handle error silently
            }
        });
    }

    private void createMedicalIDChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    MEDICAL_CHANNEL_ID,
                    "Medical ID",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Shows rider medical information on lock screen");
            channel.enableLights(true);
            channel.setLightColor(Color.RED);
            channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);

            NotificationManager manager = context.getSystemService(NotificationManager.class);
            manager.createNotificationChannel(channel);
        }
    }

    // Callback Interfaces
    public interface OnCompleteListener {
        void onSuccess();
        void onError(String error);
    }

    public interface OnDataListener<T> {
        void onDataReceived(T data);
        void onError(String error);
    }
}