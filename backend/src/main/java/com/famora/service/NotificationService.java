package com.famora.service;

import com.famora.entity.Family;
import com.famora.entity.Notification;
import com.famora.repository.FamilyRepository;
import com.famora.repository.NotificationRepository;
import com.famora.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final FamilyRepository familyRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository,
                               FamilyRepository familyRepository,
                               UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.familyRepository = familyRepository;
        this.userRepository = userRepository;
    }

    public Notification create(Long familyId, Long userId, String type, String title, String message, String severity, String actionUrl) {
        Family family = familyRepository.findById(familyId).orElse(null);
        if (family == null) return null;
        Notification n = new Notification();
        n.setFamily(family);
        if (userId != null) {
            userRepository.findById(userId).ifPresent(n::setUser);
        }
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setSeverity(severity != null ? severity : "INFO");
        n.setActionUrl(actionUrl);
        n.setIsRead(false);
        return notificationRepository.save(n);
    }
}
