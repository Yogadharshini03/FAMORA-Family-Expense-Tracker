package com.famora.repository;

import com.famora.entity.FamilyMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface FamilyMemberRepository extends JpaRepository<FamilyMember, Long> {
    List<FamilyMember> findByFamilyIdOrderByJoinedAtAsc(Long familyId);
    List<FamilyMember> findByUserId(Long userId);
    Optional<FamilyMember> findFirstByUserIdOrderByJoinedAtAsc(Long userId);
    Optional<FamilyMember> findFirstByUserIdAndStatusOrderByJoinedAtAsc(Long userId, String status);
    Optional<FamilyMember> findByIdAndFamilyId(Long id, Long familyId);
    Optional<FamilyMember> findByFamilyIdAndUserId(Long familyId, Long userId);
    long countByFamilyIdAndStatus(Long familyId, String status);
    long countByFamilyId(Long familyId);

    @Query("SELECT fm FROM FamilyMember fm JOIN FETCH fm.family WHERE fm.user.id = :userId ORDER BY fm.joinedAt ASC")
    List<FamilyMember> findByUserIdWithFamily(@Param("userId") Long userId);
}
