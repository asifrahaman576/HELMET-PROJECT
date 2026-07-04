package com.smarthelmet.rider.activities;

import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.smarthelmet.rider.R;
import com.smarthelmet.rider.managers.FirebaseManager;
import com.smarthelmet.rider.models.UserProfile;

public class ProfileSetupActivity extends AppCompatActivity {

    private EditText nameInput, bikeNumberInput, contact1Input, contact2Input;
    private Spinner bloodGroupSpinner;
    private Button saveButton;
    private ProgressBar progressBar;

    private FirebaseManager firebaseManager;
    private SharedPreferences prefs;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_profile_setup);

        firebaseManager = new FirebaseManager();
        prefs = getSharedPreferences("SmartHelmetPrefs", MODE_PRIVATE);

        initializeViews();
        setupBloodGroupSpinner();
        setupClickListeners();
    }

    private void initializeViews() {
        nameInput = findViewById(R.id.name_input);
        bikeNumberInput = findViewById(R.id.bike_number_input);
        contact1Input = findViewById(R.id.contact1_input);
        contact2Input = findViewById(R.id.contact2_input);
        bloodGroupSpinner = findViewById(R.id.blood_group_spinner);
        saveButton = findViewById(R.id.save_button);
        progressBar = findViewById(R.id.progress_bar);
    }

    private void setupBloodGroupSpinner() {
        String[] bloodGroups = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"};
        ArrayAdapter<String> adapter = new ArrayAdapter<>(
                this,
                android.R.layout.simple_spinner_item,
                bloodGroups
        );
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        bloodGroupSpinner.setAdapter(adapter);
    }

    private void setupClickListeners() {
        saveButton.setOnClickListener(v -> saveProfile());
    }

    private void saveProfile() {
        String name = nameInput.getText().toString().trim();
        String bloodGroup = bloodGroupSpinner.getSelectedItem().toString();
        String bikeNumber = bikeNumberInput.getText().toString().trim();
        String contact1 = contact1Input.getText().toString().trim();
        String contact2 = contact2Input.getText().toString().trim();

        // Validation
        if (TextUtils.isEmpty(name)) {
            nameInput.setError("Name is required");
            nameInput.requestFocus();
            return;
        }

        if (TextUtils.isEmpty(bikeNumber)) {
            bikeNumberInput.setError("Bike number is required");
            bikeNumberInput.requestFocus();
            return;
        }

        if (TextUtils.isEmpty(contact1)) {
            contact1Input.setError("Primary emergency contact is required");
            contact1Input.requestFocus();
            return;
        }

        if (contact1.length() != 10) {
            contact1Input.setError("Enter valid 10-digit number");
            contact1Input.requestFocus();
            return;
        }

        if (!TextUtils.isEmpty(contact2) && contact2.length() != 10) {
            contact2Input.setError("Enter valid 10-digit number");
            contact2Input.requestFocus();
            return;
        }

        progressBar.setVisibility(View.VISIBLE);
        saveButton.setEnabled(false);

        UserProfile profile = new UserProfile(name, bloodGroup, bikeNumber, contact1, contact2);

        firebaseManager.saveUserProfile(profile, new FirebaseManager.OnCompleteListener() {
            @Override
            public void onSuccess() {

                // FIX: Consolidated all success logic inside runOnUiThread.
                // This resolves 'Cannot resolve symbol intent' and ensures UI updates.
                runOnUiThread(() -> {
                    // 1. Declare and initialize the Intent (Resolves the 'Cannot resolve symbol' error)
                    Intent intent = new Intent(ProfileSetupActivity.this, MainActivity.class);

                    // 2. Update SharedPreferences and show Toast
                    prefs.edit().putBoolean("profile_complete", true).apply();
                    Toast.makeText(ProfileSetupActivity.this, "Profile Saved Successfully", Toast.LENGTH_SHORT).show();

                    // 3. Hide spinner and enable button
                    progressBar.setVisibility(View.GONE);
                    saveButton.setEnabled(true);

                    // 4. Navigate and finish
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(intent);
                    finish();
                });
            }

            @Override
            public void onError(String error) {
                // FIX: This block was already correct and handles the failure/spinner hide.
                runOnUiThread(() -> {
                    progressBar.setVisibility(View.GONE);
                    saveButton.setEnabled(true);
                    Toast.makeText(ProfileSetupActivity.this, "Error: " + error, Toast.LENGTH_LONG).show();
                });
            }
        });
    }
}


