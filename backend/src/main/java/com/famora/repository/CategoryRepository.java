package com.famora.repository;

import com.famora.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    @Query("SELECT c FROM Category c WHERE c.family IS NULL OR c.family.id = :familyId ORDER BY c.type ASC, c.isDefault DESC, c.name ASC")
    List<Category> findAllForFamily(@Param("familyId") Long familyId);

    @Query("SELECT c FROM Category c WHERE c.id = :id AND (c.family IS NULL OR c.family.id = :familyId)")
    Optional<Category> findAccessibleById(@Param("id") Long id, @Param("familyId") Long familyId);

    List<Category> findByFamilyIsNullOrderByTypeAscNameAsc();
    List<Category> findByFamilyIsNull();
    Optional<Category> findByFamilyIsNullAndNameIgnoreCaseAndType(String name, String type);
    long countByFamilyIsNull();
}
