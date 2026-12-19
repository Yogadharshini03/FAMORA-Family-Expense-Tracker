package com.famora.repository;

import com.famora.entity.Loan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    List<Loan> findByFamilyIdOrderByNextDueDateAsc(Long familyId);
    List<Loan> findByFamilyIdAndStatus(Long familyId, String status);
    Optional<Loan> findByIdAndFamilyId(Long id, Long familyId);

    @Query("SELECT COALESCE(SUM(l.remainingBalance), 0) FROM Loan l WHERE l.family.id = :familyId AND l.status = 'ACTIVE'")
    BigDecimal sumRemainingBalanceByFamilyId(@Param("familyId") Long familyId);

    @Query("SELECT COALESCE(SUM(l.monthlyEmi), 0) FROM Loan l WHERE l.family.id = :familyId AND l.status = 'ACTIVE'")
    BigDecimal sumMonthlyEmiByFamilyId(@Param("familyId") Long familyId);
}
