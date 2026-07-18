package com.rainbowforest.orderservice.service;

import com.rainbowforest.orderservice.domain.Order;
import com.rainbowforest.orderservice.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class PaymentExpiryScheduler {
    private static final Logger log = LoggerFactory.getLogger(PaymentExpiryScheduler.class);

    private final OrderRepository orderRepository;
    private final CheckoutService checkoutService;
    private final long expireMinutes;

    public PaymentExpiryScheduler(
            OrderRepository orderRepository,
            CheckoutService checkoutService,
            @Value("${orders.payment-expire-minutes:15}") long expireMinutes) {
        this.orderRepository = orderRepository;
        this.checkoutService = checkoutService;
        this.expireMinutes = Math.max(1, expireMinutes);
    }

    @Scheduled(fixedDelayString = "${orders.payment-expiry-scan-ms:60000}")
    public void cancelExpiredOnlinePayments() {
        LocalDateTime cutoff = LocalDateTime.now().minusMinutes(expireMinutes);
        List<Order> expiredOrders = orderRepository.findByPaymentMethodAndStatusInAndCreatedAtBefore(
                "MOMO",
                List.of("PAYMENT_PENDING", "PAYMENT_FAILED"),
                cutoff
        );

        for (Order order : expiredOrders) {
            try {
                checkoutService.expireOnlinePayment(order.getId(), expireMinutes);
            } catch (Exception exception) {
                log.warn("Khong the tu dong huy don {} sau khi het han thanh toan: {}",
                        order.getOrderCode() != null ? order.getOrderCode() : order.getId(),
                        exception.getMessage());
            }
        }
    }
}
