package com.famora.repository;

import com.famora.entity.RecurringTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RecurringTransactionRepository extends JpaRepository<RecurringTransaction, Long> {
    List<RecurringTransaction> findByFamilyIdOrderByNextRunDateAsc(Long familyId);
    List<RecurringTransaction> findByFamilyIdAndActiveTrueOrderByNextRunDateAsc(Long familyId);
    List<RecurringTransaction> findByFamilyIdAndActiveTrueAndNextRunDateBetween(Long familyId, LocalDate start, LocalDate end);
    List<RecurringTransaction> findByActiveTrueAndNextRunDateLessThanEqual(LocalDate date);
    Optional<RecurringTransaction> findByIdAndFamilyId(Long id, Long familyId);
}
