package com.famora.repository;

import com.famora.entity.FamilyInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface FamilyInvitationRepository extends JpaRepository<FamilyInvitation, Long> {
    List<FamilyInvitation> findByFamilyIdOrderByCreatedAtDesc(Long familyId);
    List<FamilyInvitation> findByEmailIgnoreCaseAndStatus(String email, String status);
    Optional<FamilyInvitation> findByToken(String token);
    Optional<FamilyInvitation> findByIdAndFamilyId(Long id, Long familyId);
}
