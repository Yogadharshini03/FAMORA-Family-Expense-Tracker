package com.famora.repository;

import com.famora.entity.EmiPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmiPaymentRepository extends JpaRepository<EmiPayment, Long> {
    List<EmiPayment> findByLoanIdAndFamilyIdOrderByPaymentDateDescIdDesc(Long loanId, Long familyId);
    List<EmiPayment> findByLoanIdAndFamilyIdOrderByPaymentDateDesc(Long loanId, Long familyId);
    List<EmiPayment> findByFamilyIdOrderByPaymentDateDescIdDesc(Long familyId);
}
