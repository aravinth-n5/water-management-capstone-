package com.watersupply.dto;

public class AuthResponse {

    private String token;
    private String username;
    private String role;
    private boolean hasProfile;

    public AuthResponse() {
    }

    public AuthResponse(String token, String username, String role) {
        this.token = token;
        this.username = username;
        this.role = role;
        this.hasProfile = false;
    }

    public AuthResponse(String token, String username, String role, boolean hasProfile) {
        this.token = token;
        this.username = username;
        this.role = role;
        this.hasProfile = hasProfile;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isHasProfile() {
        return hasProfile;
    }

    public void setHasProfile(boolean hasProfile) {
        this.hasProfile = hasProfile;
    }
}
