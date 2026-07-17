package com.watersupply.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;

public class CompleteProfileRequest {

    @NotNull(message = "Zone ID is required")
    private Long zoneId;

    @NotNull(message = "Initial water usage is required")
    @DecimalMin(value = "0.0", inclusive = false, message = "Initial water usage must be greater than 0")
    @DecimalMax(value = "10000.0", message = "Initial water usage can be at most 10000 liters")
    private Double initialUsageLiters;

    @NotBlank(message = "Address is required")
    private String address;

    public CompleteProfileRequest() {
    }

    public CompleteProfileRequest(Long zoneId, Double initialUsageLiters, String address) {
        this.zoneId = zoneId;
        this.initialUsageLiters = initialUsageLiters;
        this.address = address;
    }

    public Long getZoneId() {
        return zoneId;
        
    }

    public void setZoneId(Long zoneId) {
        this.zoneId = zoneId;
    }

    public Double getInitialUsageLiters() {
        return initialUsageLiters;
    }

    public void setInitialUsageLiters(Double initialUsageLiters) {
        this.initialUsageLiters = initialUsageLiters;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }
}
