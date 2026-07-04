package com.smarthelmet.rider.activities;

import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;
import com.smarthelmet.rider.R;
import com.smarthelmet.rider.managers.FirebaseManager;
import com.smarthelmet.rider.models.UserProfile;

public class SettingsActivity extends AppCompatActivity {

    private TextView profileName, profileBlood, profileBike, profileContact1, profileContact2;
    private RadioGroup sensitivityGroup;
    private Button logoutButton, viewLogsButton;

    private FirebaseManager firebaseManager;
    private FirebaseAuth mAuth;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_settings);

        firebaseManager = new FirebaseManager();
        mAuth = FirebaseAuth.getInstance();

        initializeViews();
        loadUserProfile();
        setupClickListeners();
    }

    private void initializeViews() {
        profileName = findViewById(R.id.profile_name);
        profileBlood = findViewById(R.id.profile_blood);
        profileBike = findViewById(R.id.profile_bike);
        profileContact1 = findViewById(R.id.profile_contact1);
        profileContact2 = findViewById(R.id.profile_contact2);
        sensitivityGroup = findViewById(R.id.sensitivity_group);
        logoutButton = findViewById(R.id.logout_button);
        viewLogsButton = findViewById(R.id.view_logs_button);
    }

    private void loadUserProfile() {
        firebaseManager.getUserProfile(new FirebaseManager.OnDataListener<UserProfile>() {
            @Override
            public void onDataReceived(UserProfile profile) {
                profileName.setText("Name: " + profile.getName());
                profileBlood.setText("Blood Group: " + profile.getBloodGroup());
                profileBike.setText("Bike Number: " + profile.getBikeNumber());
                profileContact1.setText("Emergency 1: " + profile.getEmergencyContact1());
                profileContact2.setText("Emergency 2: " +
                        (profile.getEmergencyContact2() != null ? profile.getEmergencyContact2() : "Not set"));
            }

            @Override
            public void onError(String error) {
                Toast.makeText(SettingsActivity.this, "Error loading profile", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void setupClickListeners() {
        sensitivityGroup.setOnCheckedChangeListener((group, checkedId) -> {
            RadioButton selectedButton = findViewById(checkedId);
            String sensitivity = selectedButton.getText().toString();

            // Send sensitivity to MainActivity to forward to ESP32
            Intent intent = new Intent("SENSITIVITY_CHANGED");
            intent.putExtra("level", sensitivity);
            sendBroadcast(intent);

            Toast.makeText(this, "Sensitivity set to " + sensitivity, Toast.LENGTH_SHORT).show();
        });

        logoutButton.setOnClickListener(v -> showLogoutDialog());

        viewLogsButton.setOnClickListener(v -> {
            Toast.makeText(this, "Crash logs feature coming soon", Toast.LENGTH_SHORT).show();
            // TODO: Implement CrashLogsActivity
        });
    }

    private void showLogoutDialog() {
        new AlertDialog.Builder(this)
                .setTitle("Logout")
                .setMessage("Are you sure you want to logout?")
                .setPositiveButton("Yes", (dialog, which) -> {
                    mAuth.signOut();
                    getSharedPreferences("SmartHelmetPrefs", MODE_PRIVATE)
                            .edit()
                            .clear()
                            .apply();

                    // Navigate to LoginActivity
                    Intent intent = new Intent(SettingsActivity.this, LoginActivity.class);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(intent);
                    finish();
                })
                .setNegativeButton("Cancel", null)
                .show();
    }
}