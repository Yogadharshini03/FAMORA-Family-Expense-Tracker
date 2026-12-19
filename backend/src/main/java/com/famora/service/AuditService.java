package com.famora.service;

import com.famora.entity.AuditLog;
import com.famora.repository.AuditLogRepository;
import com.famora.repository.FamilyRepository;
import com.famora.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final FamilyRepository familyRepository;
    private final UserRepository userRepository;

    public AuditService(AuditLogRepository auditLogRepository,
                        FamilyRepository familyRepository,
                        UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.familyRepository = familyRepository;
        this.userRepository = userRepository;
    }

    public void log(Long familyId, Long userId, String userName, String action, String entityType, Long entityId, String details) {
        AuditLog entry = new AuditLog();
        if (familyId != null) {
            familyRepository.findById(familyId).ifPresent(entry::setFamily);
        }
        if (userId != null) {
            userRepository.findById(userId).ifPresent(entry::setUser);
        }
        entry.setUserName(userName != null ? userName : "System");
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details);
        auditLogRepository.save(entry);
    }
}
