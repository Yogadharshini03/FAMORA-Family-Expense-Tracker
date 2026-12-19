package com.famora.repository;

import com.famora.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    Optional<Transaction> findByIdAndFamilyId(Long id, Long familyId);

    List<Transaction> findByFamilyIdOrderByTransactionDateDescCreatedAtDesc(Long familyId);
    List<Transaction> findTop10ByFamilyIdOrderByTransactionDateDescCreatedAtDesc(Long familyId);
    List<Transaction> findByFamilyIdAndTransactionDateBetweenOrderByTransactionDateDescCreatedAtDesc(Long familyId, LocalDate start, LocalDate end);
    List<Transaction> findByFamilyIdAndTypeAndTransactionDateBetween(Long familyId, String type, LocalDate start, LocalDate end);

    @Query("SELECT t FROM Transaction t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.familyMember WHERE t.family.id = :familyId ORDER BY t.transactionDate DESC, t.createdAt DESC")
    List<Transaction> findAllByFamilyIdWithDetails(@Param("familyId") Long familyId);

    @Query("SELECT t FROM Transaction t LEFT JOIN FETCH t.category LEFT JOIN FETCH t.familyMember WHERE t.family.id = :familyId AND t.transactionDate BETWEEN :start AND :end ORDER BY t.transactionDate DESC, t.createdAt DESC")
    List<Transaction> findByFamilyIdAndDateBetween(@Param("familyId") Long familyId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.family.id = :familyId AND t.type = :type AND t.transactionDate BETWEEN :start AND :end")
    BigDecimal sumByFamilyTypeAndDateBetween(@Param("familyId") Long familyId, @Param("type") String type, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.family.id = :familyId AND t.type = :type")
    BigDecimal sumByFamilyAndType(@Param("familyId") Long familyId, @Param("type") String type);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.family.id = :familyId AND t.category.id = :categoryId AND t.type = 'EXPENSE' AND t.transactionDate BETWEEN :start AND :end")
    BigDecimal sumExpenseByFamilyCategoryAndDateBetween(@Param("familyId") Long familyId, @Param("categoryId") Long categoryId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT COALESCE(AVG(t.amount), 0) FROM Transaction t WHERE t.family.id = :familyId AND t.category.id = :categoryId AND t.type = 'EXPENSE'")
    BigDecimal avgExpenseByCategory(@Param("familyId") Long familyId, @Param("categoryId") Long categoryId);

    @Query("SELECT t FROM Transaction t WHERE t.family.id = :familyId AND (LOWER(t.title) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(COALESCE(t.description, '')) LIKE LOWER(CONCAT('%', :q, '%'))) ORDER BY t.transactionDate DESC")
    List<Transaction> searchByFamily(@Param("familyId") Long familyId, @Param("q") String query);
}
