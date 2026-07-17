package com.watersupply.repository;

import com.watersupply.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PredictionRepository extends JpaRepository<Prediction, Long> {
    List<Prediction> findByZoneIdOrderByPredictionDateAsc(Long zoneId);
    Optional<Prediction> findByZoneIdAndPredictionDate(Long zoneId, LocalDate date);
    List<Prediction> findByZoneIdAndPredictionDateBetweenOrderByPredictionDateAsc(
            Long zoneId, LocalDate start, LocalDate end);
}
