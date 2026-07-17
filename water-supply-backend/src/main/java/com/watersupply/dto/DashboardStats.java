package com.watersupply.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStats {
    private int zones;
    private int leakages;
    private int consumers;
    private int maintenance;
    private double totalRevenue;
    
    // For Line Chart (Leakages Trend) - e.g., mapping date to count
    private List<Map<String, Object>> leakagesTrend;
    
    // For Bar Chart (Zone Water Level)
    private List<Map<String, Object>> zoneWaterLevels;
    
    // For Pie Chart (User Role Distribution)
    private List<Map<String, Object>> userRoleDistribution;
}
