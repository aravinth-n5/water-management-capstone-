package com.watersupply.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.watersupply.entity.Consumer;

@Repository
public interface ConsumerRepository extends JpaRepository<Consumer, Long> {
    java.util.Optional<Consumer> findByUserId(Long userId);
    java.util.List<Consumer> findByZoneId(Long zoneId);
}
