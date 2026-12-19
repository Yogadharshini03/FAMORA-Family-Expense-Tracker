package com.famora.service;

import com.famora.dto.AuthDtos.*;
import com.famora.entity.*;
import com.famora.exception.BadRequestException;
import com.famora.exception.ResourceNotFoundException;
import com.famora.exception.UnauthorizedException;
import com.famora.repository.*;
import com.famora.security.CustomUserDetailsService;
import com.famora.security.JwtTokenProvider;
import com.famora.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private static final String[] AVATAR_COLORS = {
        "#10b981", "#8b5cf6", "#3b82f6", "#f59e0b", "#ec4899", "#06b6d4", "#14b8a6"
    };

    private final UserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final CategoryRepository categoryRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final BudgetRepository budgetRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final CustomUserDetailsService userDetailsService;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public AuthService(UserRepository userRepository,
                       FamilyRepository familyRepository,
                       FamilyMemberRepository familyMemberRepository,
                       CategoryRepository categoryRepository,
                       SavingsGoalRepository savingsGoalRepository,
                       BudgetRepository budgetRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       CustomUserDetailsService userDetailsService,
                       AuditService auditService,
                       NotificationService notificationService) {
        this.userRepository = userRepository;
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.categoryRepository = categoryRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.budgetRepository = budgetRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.userDetailsService = userDetailsService;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("Passwords do not match.");
        }
        if (userRepository.existsByEmailIgnoreCase(req.getEmail())) {
            throw new BadRequestException("An account with this email already exists.");
        }

        String currency = (req.getCurrency() == null || req.getCurrency().isBlank()) ? "INR" : req.getCurrency().toUpperCase();
        String lang = (req.getPreferredLanguage() == null || req.getPreferredLanguage().isBlank()) ? "en" : req.getPreferredLanguage();

        User user = new User();
        user.setFullName(req.getFullName().trim());
        user.setEmail(req.getEmail().trim().toLowerCase());
        user.setPhoneNumber(req.getPhoneNumber());
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setCurrency(currency);
        user.setPreferredLanguage(lang);
        user.setThemePreference("dark");
        user.setEmailVerified(false);
        String verificationToken = UUID.randomUUID().toString().replace("-", "");
        user.setVerificationToken(verificationToken);
        user.setVerificationTokenExpiry(LocalDateTime.now().plusHours(24));

        Family family;
        String memberRole;
        if (req.getInviteCode() != null && !req.getInviteCode().isBlank()) {
            family = familyRepository.findByInviteCode(req.getInviteCode().trim().toUpperCase())
                    .orElseThrow(() -> new BadRequestException("Invalid family invite code."));
            memberRole = "MEMBER";
            user.setRole("MEMBER");
        } else {
            family = new Family();
            family.setName(req.getFamilyName().trim());
            family.setCurrency(currency);
            family.setPreferredLanguage(lang);
            family.setInviteCode(generateInviteCode());
            family.setOnboardingCompleted(false);
            family.setOnboardingStep(1);
            family = familyRepository.save(family);
            memberRole = "ADMIN";
            user.setRole("ADMIN");
        }

        user = userRepository.save(user);

        FamilyMember fm = new FamilyMember();
        fm.setFamily(family);
        fm.setUser(user);
        fm.setDisplayName(user.getFullName());
        fm.setEmail(user.getEmail());
        fm.setRelationLabel("ADMIN".equals(memberRole) ? "Head of Family" : "Member");
        fm.setRole(memberRole);
        fm.setAvatarColor(AVATAR_COLORS[(int) (user.getId() % AVATAR_COLORS.length)]);
        fm.setStatus("ACTIVE");
        familyMemberRepository.save(fm);

        auditService.log(family.getId(), user.getId(), user.getFullName(),
                "REGISTER", "USER", user.getId(),
                "Joined family " + family.getName() + " as " + memberRole);

        notificationService.create(family.getId(), user.getId(), "SYSTEM",
                "Welcome to FAMORA!",
                "Your family workspace '" + family.getName() + "' is ready. Complete onboarding to unlock personalized AI insights.",
                "SUCCESS", "/onboarding");

        UserPrincipal principal = userDetailsService.toPrincipal(user);
        String token = jwtTokenProvider.generateToken(principal.getId(), principal.getEmail(), principal.getFamilyId(), principal.getRole(), false);
        AuthResponse res = new AuthResponse(token, buildProfile(user));
        res.verificationTokenPreview = verificationToken;
        res.message = "Account created successfully! Verify your email using the token provided (SMTP not configured).";
        return res;
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.getEmail().trim())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new UnauthorizedException("This account has been deactivated.");
        }
        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        UserPrincipal principal = userDetailsService.toPrincipal(user);
        String token = jwtTokenProvider.generateToken(principal.getId(), principal.getEmail(), principal.getFamilyId(), principal.getRole(), req.isRememberMe());
        AuthResponse res = new AuthResponse(token, buildProfile(user));
        res.message = "Signed in successfully.";
        return res;
    }

    @Transactional
    public String requestPasswordReset(ForgotPasswordRequest req) {
        Optional<User> opt = userRepository.findByEmailIgnoreCase(req.getEmail().trim());
        if (opt.isEmpty()) {
            return null;
        }
        User user = opt.get();
        String token = UUID.randomUUID().toString().replace("-", "");
        user.setResetToken(token);
        user.setResetTokenExpiry(LocalDateTime.now().plusHours(1));
        userRepository.save(user);
        return token;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        User user = userRepository.findByResetToken(req.getToken().trim())
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset token."));
        if (user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("This password reset token has expired.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);
    }

    @Transactional
    public void verifyEmail(VerifyEmailRequest req) {
        User user = userRepository.findByVerificationToken(req.getToken().trim())
                .orElseThrow(() -> new BadRequestException("Invalid verification token."));
        if (user.getVerificationTokenExpiry() != null && user.getVerificationTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Verification token has expired.");
        }
        user.setEmailVerified(true);
        user.setVerificationToken(null);
        user.setVerificationTokenExpiry(null);
        userRepository.save(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return buildProfile(user);
    }

    @Transactional
    public UserProfileDto updateProfile(Long userId, UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (req.getFullName() != null && !req.getFullName().isBlank()) user.setFullName(req.getFullName().trim());
        if (req.getPhoneNumber() != null) user.setPhoneNumber(req.getPhoneNumber().trim());
        if (req.getCurrency() != null && !req.getCurrency().isBlank()) user.setCurrency(req.getCurrency().toUpperCase());
        if (req.getPreferredLanguage() != null) user.setPreferredLanguage(req.getPreferredLanguage());
        if (req.getThemePreference() != null) user.setThemePreference(req.getThemePreference());
        if (req.getNotificationBudgetAlerts() != null) user.setNotificationBudgetAlerts(req.getNotificationBudgetAlerts());
        if (req.getNotificationBillReminders() != null) user.setNotificationBillReminders(req.getNotificationBillReminders());
        if (req.getNotificationEmiReminders() != null) user.setNotificationEmiReminders(req.getNotificationEmiReminders());
        if (req.getNotificationFamilyActivity() != null) user.setNotificationFamilyActivity(req.getNotificationFamilyActivity());
        if (req.getNotificationSavingsUpdates() != null) user.setNotificationSavingsUpdates(req.getNotificationSavingsUpdates());
        if (req.getPrivacyHideAmounts() != null) user.setPrivacyHideAmounts(req.getPrivacyHideAmounts());
        user = userRepository.save(user);
        return buildProfile(user);
    }

    @Transactional
    public UserProfileDto saveOnboarding(UserPrincipal principal, OnboardingRequest req) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));

        if (req.getFamilyName() != null && !req.getFamilyName().isBlank()) {
            family.setName(req.getFamilyName().trim());
        }
        if (req.getCurrency() != null && !req.getCurrency().isBlank()) {
            family.setCurrency(req.getCurrency().toUpperCase());
            user.setCurrency(req.getCurrency().toUpperCase());
        }
        if (req.getMonthlyIncome() != null) {
            family.setMonthlyIncome(req.getMonthlyIncome());
        }
        if (req.getMonthlyBudget() != null) {
            family.setMonthlyBudget(req.getMonthlyBudget());
            LocalDate now = LocalDate.now();
            Optional<Budget> overall = budgetRepository
                    .findByFamilyIdAndCategoryIdAndBudgetYearAndBudgetMonthAndPeriodType(
                            family.getId(), null, now.getYear(), now.getMonthValue(), "MONTHLY");
            Budget b = overall.orElseGet(Budget::new);
            b.setFamily(family);
            b.setCategory(null);
            b.setName("Monthly Household Budget");
            b.setAmountLimit(req.getMonthlyBudget());
            b.setPeriodType("MONTHLY");
            b.setBudgetMonth(now.getMonthValue());
            b.setBudgetYear(now.getYear());
            b.setAlertThresholdPercent(80);
            budgetRepository.save(b);
        }
        if (req.getMembers() != null && !req.getMembers().isEmpty()) {
            List<FamilyMember> existing = familyMemberRepository.findByFamilyIdOrderByJoinedAtAsc(family.getId());
            int idx = existing.size();
            for (OnboardingRequest.OnboardingMember m : req.getMembers()) {
                if (m.displayName == null || m.displayName.isBlank()) continue;
                boolean duplicate = existing.stream().anyMatch(e -> e.getDisplayName().equalsIgnoreCase(m.displayName.trim()));
                if (duplicate) continue;
                FamilyMember fm = new FamilyMember();
                fm.setFamily(family);
                fm.setDisplayName(m.displayName.trim());
                fm.setEmail(m.email);
                fm.setRelationLabel(m.relationLabel != null ? m.relationLabel : "Member");
                fm.setRole("MEMBER");
                fm.setMonthlyAllowance(m.monthlyAllowance != null ? m.monthlyAllowance : BigDecimal.ZERO);
                fm.setAvatarColor(AVATAR_COLORS[idx % AVATAR_COLORS.length]);
                fm.setStatus("ACTIVE");
                familyMemberRepository.save(fm);
                idx++;
            }
        }
        if (req.getGoals() != null && !req.getGoals().isEmpty()) {
            for (OnboardingRequest.OnboardingGoal g : req.getGoals()) {
                if (g.name == null || g.name.isBlank() || g.targetAmount == null) continue;
                SavingsGoal sg = new SavingsGoal();
                sg.setFamily(family);
                sg.setName(g.name.trim());
                sg.setCategory(g.category != null ? g.category : "General");
                sg.setTargetAmount(g.targetAmount);
                sg.setCurrentAmount(g.currentAmount != null ? g.currentAmount : BigDecimal.ZERO);
                if (g.targetDate != null && !g.targetDate.isBlank()) {
                    sg.setTargetDate(LocalDate.parse(g.targetDate));
                }
                sg.setColor("#10b981");
                sg.setStatus("ACTIVE");
                savingsGoalRepository.save(sg);
            }
        }
        if (req.getStep() != null) family.setOnboardingStep(req.getStep());
        if (Boolean.TRUE.equals(req.getCompleted())) {
            family.setOnboardingCompleted(true);
            family.setOnboardingStep(6);
            auditService.log(family.getId(), user.getId(), user.getFullName(),
                    "ONBOARDING_COMPLETE", "FAMILY", family.getId(),
                    "Completed guided onboarding setup for " + family.getName());
        }
        familyRepository.save(family);
        userRepository.save(user);
        return buildProfile(user);
    }

    @Transactional
    public void deactivateAccount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setActive(false);
        userRepository.save(user);
    }

    public UserProfileDto buildProfile(User user) {
        UserProfileDto dto = new UserProfileDto();
        dto.id = user.getId();
        dto.fullName = user.getFullName();
        dto.email = user.getEmail();
        dto.phoneNumber = user.getPhoneNumber();
        dto.avatarUrl = user.getAvatarUrl();
        dto.currency = user.getCurrency();
        dto.preferredLanguage = user.getPreferredLanguage();
        dto.themePreference = user.getThemePreference();
        dto.emailVerified = user.getEmailVerified();
        dto.notificationBudgetAlerts = user.getNotificationBudgetAlerts();
        dto.notificationBillReminders = user.getNotificationBillReminders();
        dto.notificationEmiReminders = user.getNotificationEmiReminders();
        dto.notificationFamilyActivity = user.getNotificationFamilyActivity();
        dto.notificationSavingsUpdates = user.getNotificationSavingsUpdates();
        dto.privacyHideAmounts = user.getPrivacyHideAmounts();

        Optional<FamilyMember> membership = familyMemberRepository.findFirstByUserIdOrderByJoinedAtAsc(user.getId());
        if (membership.isPresent()) {
            FamilyMember fm = membership.get();
            Family fam = fm.getFamily();
            dto.familyId = fam.getId();
            dto.familyMemberId = fm.getId();
            dto.familyName = fam.getName();
            dto.familyInviteCode = fam.getInviteCode();
            dto.onboardingCompleted = fam.getOnboardingCompleted();
            dto.onboardingStep = fam.getOnboardingStep();
            dto.familyMonthlyIncome = fam.getMonthlyIncome();
            dto.familyMonthlyBudget = fam.getMonthlyBudget();
            dto.emergencyFundTargetMonths = fam.getEmergencyFundTargetMonths();
            dto.role = fm.getRole();
        } else {
            dto.role = user.getRole();
        }
        return dto;
    }

    private String generateInviteCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        SecureRandom random = new SecureRandom();
        String code;
        do {
            StringBuilder sb = new StringBuilder("FAM-");
            for (int i = 0; i < 6; i++) {
                sb.append(chars.charAt(random.nextInt(chars.length())));
            }
            code = sb.toString();
        } while (familyRepository.existsByInviteCode(code));
        return code;
    }
}
