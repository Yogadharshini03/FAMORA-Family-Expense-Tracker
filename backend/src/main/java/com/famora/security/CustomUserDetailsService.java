package com.famora.security;

import com.famora.entity.FamilyMember;
import com.famora.entity.User;
import com.famora.repository.FamilyMemberRepository;
import com.famora.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final FamilyMemberRepository familyMemberRepository;

    public CustomUserDetailsService(UserRepository userRepository, FamilyMemberRepository familyMemberRepository) {
        this.userRepository = userRepository;
        this.familyMemberRepository = familyMemberRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        return toPrincipal(user);
    }

    @Transactional(readOnly = true)
    public UserPrincipal loadUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + userId));
        return toPrincipal(user);
    }

    public UserPrincipal toPrincipal(User user) {
        Optional<FamilyMember> membership = familyMemberRepository.findFirstByUserIdOrderByJoinedAtAsc(user.getId());
        Long familyId = membership.map(m -> m.getFamily().getId()).orElse(null);
        Long memberId = membership.map(FamilyMember::getId).orElse(null);
        String effectiveRole = membership.map(FamilyMember::getRole).orElse(user.getRole());
        return new UserPrincipal(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPasswordHash(),
                effectiveRole,
                familyId,
                memberId,
                Boolean.TRUE.equals(user.getActive())
        );
    }
}
