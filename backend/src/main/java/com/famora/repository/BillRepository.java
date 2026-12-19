package com.famora.repository;

import com.famora.entity.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    List<Bill> findByFamilyIdOrderByDueDateAsc(Long familyId);
    List<Bill> findByFamilyIdAndDueDateBetweenOrderByDueDateAsc(Long familyId, LocalDate start, LocalDate end);
    Optional<Bill> findByIdAndFamilyId(Long id, Long familyId);

    @Query("SELECT b FROM Bill b LEFT JOIN FETCH b.category WHERE b.family.id = :familyId ORDER BY b.dueDate ASC")
    List<Bill> findByFamilyIdWithCategory(@Param("familyId") Long familyId);
}
