package com.rainbowforest.orderservice.consumer;

import com.rainbowforest.orderservice.service.CheckoutService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class PaymentEventConsumer {

    @Autowired
    private CheckoutService checkoutService;

    @KafkaListener(topics = "payment-events", groupId = "order-payment-group")
    public void consumePaymentEvent(Map<String, Object> paymentEvent) {
        System.out.println("Nhận payment-events từ Kafka: " + paymentEvent);
        
        try {
            Long orderId = Long.parseLong(paymentEvent.get("orderId").toString());
            String paymentStatus = paymentEvent.getOrDefault("paymentStatus", "PAID").toString();
            String status = paymentEvent.getOrDefault("status", "CONFIRMED").toString();
            String reason = paymentEvent.getOrDefault("reason", "MoMo da thanh toan thanh cong, he thong tu dong xac nhan don").toString();
            
            checkoutService.applyPaymentResult(orderId, paymentStatus, status, reason);
        } catch (Exception e) {
            System.err.println("Lỗi xử lý payment-events: " + e.getMessage());
        }
    }
}
