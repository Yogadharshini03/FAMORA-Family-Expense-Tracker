package com.famora.repository;

import com.famora.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findTop40ByFamilyIdOrderByCreatedAtDesc(Long familyId);
    List<AuditLog> findTop30ByFamilyIdOrderByCreatedAtDesc(Long familyId);
}
