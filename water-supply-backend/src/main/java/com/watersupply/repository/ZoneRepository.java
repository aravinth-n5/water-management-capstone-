package com.watersupply.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.watersupply.entity.Zone;

@Repository
public interface ZoneRepository
        extends JpaRepository<Zone, Long> {
    java.util.List<Zone> findByStatus(String status);
}