package com.watersupply.controller;

import com.watersupply.entity.Prediction;
import com.watersupply.repository.ZoneRepository;
import com.watersupply.service.PredictionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/predictions")
@CrossOrigin(origins = "http://localhost:3000")
public class PredictionController {

    private final PredictionService predictionService;
    private final ZoneRepository zoneRepository;

    public PredictionController(PredictionService predictionService,
                                ZoneRepository zoneRepository) {
        this.predictionService = predictionService;
        this.zoneRepository = zoneRepository;
    }

    /**
     * GET /api/predictions/zone/{zoneId}
     * Returns predicted usage for the next 7 days plus chart data and insight.
     */
    @GetMapping("/zone/{zoneId}")
    public ResponseEntity<?> getPredictionsForZone(@PathVariable Long zoneId) {
        if (zoneId == null || !zoneRepository.existsById(zoneId)) {
            return ResponseEntity.notFound().build();
        }
        Map<String, Object> data = predictionService.getChartData(zoneId);
        return ResponseEntity.ok(data);
    }

    /**
     * POST /api/predictions/zone/{zoneId}/refresh
     * Forces a recalculation of predictions from latest data.
     */
    @PostMapping("/zone/{zoneId}/refresh")
    public ResponseEntity<?> refreshPredictions(@PathVariable Long zoneId) {
        if (zoneId == null || !zoneRepository.existsById(zoneId)) {
            return ResponseEntity.notFound().build();
        }
        List<Prediction> predictions = predictionService.generatePredictions(zoneId);
        return ResponseEntity.ok(Map.of(
                "message", "Predictions refreshed successfully",
                "count", predictions.size(),
                "predictions", predictions
        ));
    }

    /**
     * GET /api/predictions/all
     * Returns predictions for ALL zones — used by admin dashboard.
     */
    @GetMapping("/all")
    public ResponseEntity<?> getAllZonePredictions() {
        List<Map<String, Object>> result = new java.util.ArrayList<>();
        zoneRepository.findAll().forEach(zone -> {
            try {
                Map<String, Object> data = predictionService.getChartData(zone.getId());
                data.put("zoneName", zone.getName());
                result.add(data);
            } catch (Exception e) {
                // Skip zones that fail
            }
        });
        return ResponseEntity.ok(result);
    }
}
