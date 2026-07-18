package com.rainbowforest.paymentservice.dto;

import lombok.Data;

@Data
public class PaymentRequest {
    private Long orderId;
    private Long amount;
    private String orderInfo;
}
