package com.smarthelmet.rider.models;

public class CrashLog {
    private String date;
    private String location;
    private String gForce;

    public CrashLog() {
        // Required empty constructor for Firebase
    }

    public CrashLog(String date, String location, String gForce) {
        this.date = date;
        this.location = location;
        this.gForce = gForce;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getGForce() {
        return gForce;
    }

    public void setGForce(String gForce) {
        this.gForce = gForce;
    }
}