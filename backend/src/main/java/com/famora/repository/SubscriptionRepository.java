package com.famora.repository;

import com.famora.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findByFamilyIdOrderByNextBillingDateAsc(Long familyId);
    List<Subscription> findByFamilyIdAndActiveTrueOrderByNextBillingDateAsc(Long familyId);
    List<Subscription> findByFamilyIdAndActiveTrueAndNextBillingDateBetween(Long familyId, LocalDate start, LocalDate end);
    Optional<Subscription> findByIdAndFamilyId(Long id, Long familyId);
}
