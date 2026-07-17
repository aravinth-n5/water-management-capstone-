package com.watersupply.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.watersupply.entity.Leakage;

@Repository
public interface LeakageRepository extends JpaRepository<Leakage, Long> {
}
