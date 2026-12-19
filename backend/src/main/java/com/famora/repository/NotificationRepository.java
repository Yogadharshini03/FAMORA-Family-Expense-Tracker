package com.famora.repository;

import com.famora.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop50ByFamilyIdOrderByCreatedAtDesc(Long familyId);
    long countByFamilyIdAndIsReadFalse(Long familyId);
    Optional<Notification> findByIdAndFamilyId(Long id, Long familyId);
    List<Notification> findByFamilyIdAndIsReadFalse(Long familyId);
}
