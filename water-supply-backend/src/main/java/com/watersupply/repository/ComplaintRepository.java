package com.watersupply.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.watersupply.entity.Complaint;
import java.util.List;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByConsumerId(Long consumerId);
    void deleteByConsumerId(Long consumerId);
}
