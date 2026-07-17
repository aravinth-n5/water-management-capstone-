package com.watersupply.repository;

import com.watersupply.entity.UsageReading;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface UsageReadingRepository extends JpaRepository<UsageReading, Long> {
    List<UsageReading> findByConsumerIdOrderByReadingDateDesc(Long consumerId);
    void deleteByConsumerId(Long consumerId);
}
