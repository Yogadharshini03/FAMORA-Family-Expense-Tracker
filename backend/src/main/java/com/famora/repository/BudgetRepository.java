package com.famora.repository;

import com.famora.entity.Budget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findByFamilyIdOrderByBudgetYearDescBudgetMonthDescIdDesc(Long familyId);
    List<Budget> findByFamilyIdOrderByBudgetYearDescBudgetMonthDesc(Long familyId);
    List<Budget> findByFamilyIdAndBudgetYearAndBudgetMonthOrderByIdAsc(Long familyId, Integer year, Integer month);
    Optional<Budget> findByIdAndFamilyId(Long id, Long familyId);
    Optional<Budget> findByFamilyIdAndCategoryIsNullAndBudgetYearAndBudgetMonth(Long familyId, Integer year, Integer month);
    Optional<Budget> findByFamilyIdAndCategoryIdAndBudgetYearAndBudgetMonth(Long familyId, Long categoryId, Integer year, Integer month);
    Optional<Budget> findByFamilyIdAndCategoryIdAndBudgetYearAndBudgetMonthAndPeriodType(Long familyId, Long categoryId, Integer year, Integer month, String periodType);

    @Query("SELECT b FROM Budget b LEFT JOIN FETCH b.category WHERE b.family.id = :familyId AND b.budgetMonth = :month AND b.budgetYear = :year ORDER BY b.id ASC")
    List<Budget> findByFamilyIdAndMonthAndYear(@Param("familyId") Long familyId, @Param("month") Integer month, @Param("year") Integer year);
}
