package com.famora.repository;

import com.famora.entity.SavingsGoal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface SavingsGoalRepository extends JpaRepository<SavingsGoal, Long> {
    List<SavingsGoal> findByFamilyIdOrderByCreatedAtDesc(Long familyId);
    Optional<SavingsGoal> findByIdAndFamilyId(Long id, Long familyId);

    @Query("SELECT COALESCE(SUM(g.currentAmount), 0) FROM SavingsGoal g WHERE g.family.id = :familyId")
    BigDecimal sumCurrentSavingsByFamilyId(@Param("familyId") Long familyId);
}
