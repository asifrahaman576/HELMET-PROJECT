package com.smarthelmet.rider.models;

public class UserProfile {
    private String name;
    private String bloodGroup;
    private String bikeNumber;
    private String emergencyContact1;
    private String emergencyContact2;

    public UserProfile() {
        // Required empty constructor for Firebase
    }

    public UserProfile(String name, String bloodGroup, String bikeNumber,
                       String emergencyContact1, String emergencyContact2) {
        this.name = name;
        this.bloodGroup = bloodGroup;
        this.bikeNumber = bikeNumber;
        this.emergencyContact1 = emergencyContact1;
        this.emergencyContact2 = emergencyContact2;
    }

    // Getters and Setters
    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(String bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public String getBikeNumber() {
        return bikeNumber;
    }

    public void setBikeNumber(String bikeNumber) {
        this.bikeNumber = bikeNumber;
    }

    public String getEmergencyContact1() {
        return emergencyContact1;
    }

    public void setEmergencyContact1(String emergencyContact1) {
        this.emergencyContact1 = emergencyContact1;
    }

    public String getEmergencyContact2() {
        return emergencyContact2;
    }

    public void setEmergencyContact2(String emergencyContact2) {
        this.emergencyContact2 = emergencyContact2;
    }
}