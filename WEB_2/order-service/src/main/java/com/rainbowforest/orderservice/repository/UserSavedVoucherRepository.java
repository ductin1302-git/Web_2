package com.rainbowforest.orderservice.repository;

import com.rainbowforest.orderservice.domain.UserSavedVoucher;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserSavedVoucherRepository extends JpaRepository<UserSavedVoucher, Long> {
    List<UserSavedVoucher> findByUserIdOrderBySavedAtDesc(Long userId);
    Optional<UserSavedVoucher> findByUserIdAndVoucherId(Long userId, Long voucherId);
    boolean existsByUserIdAndVoucherId(Long userId, Long voucherId);
}
