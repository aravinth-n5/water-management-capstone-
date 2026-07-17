package com.watersupply.repository;

import com.watersupply.entity.EmailVerification;
import com.watersupply.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerification, Long> {
    Optional<EmailVerification> findByUser(User user);
    Optional<EmailVerification> findByUser_Username(String username);
}
