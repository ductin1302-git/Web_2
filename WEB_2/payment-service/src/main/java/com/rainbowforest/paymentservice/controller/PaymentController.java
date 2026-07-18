package com.rainbowforest.paymentservice.controller;

import com.rainbowforest.paymentservice.dto.PaymentRequest;
import com.rainbowforest.paymentservice.service.MoMoService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/momo")
public class PaymentController {

    @Autowired
    private MoMoService moMoService;

    @Autowired
    private KafkaTemplate<String, Object> kafkaTemplate;

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${order.service.base-url:http://localhost:8813}")
    private String orderServiceBaseUrl;

    @PostMapping("/create")
    public ResponseEntity<?> createPayment(@RequestBody PaymentRequest request) {
        try {
            String payUrl = moMoService.createPayment(request.getOrderId(), request.getAmount(), request.getOrderInfo());
            Map<String, String> response = new HashMap<>();
            response.put("payUrl", payUrl);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/return")
    public void momoReturn(@RequestParam Map<String, String> params, HttpServletResponse response) throws IOException {
        String resultCode = params.get("resultCode");
        String orderIdRaw = params.get("orderId");
        if (orderIdRaw != null && orderIdRaw.contains("_")) {
            String actualOrderId = orderIdRaw.split("_")[0];
            if ("0".equals(resultCode)) {
                syncOrderPayment(Long.parseLong(actualOrderId), "PAID", "CONFIRMED", "MoMo da thanh toan thanh cong, he thong tu dong xac nhan don");
                response.sendRedirect("http://localhost:5173/checkout/success?orderId=" + actualOrderId);
            } else {
                syncOrderPayment(Long.parseLong(actualOrderId), "FAILED", "PAYMENT_FAILED", "Thanh toan MoMo that bai hoac bi huy");
                response.sendRedirect("http://localhost:5173/checkout/fail?orderId=" + actualOrderId);
            }
        } else {
            response.sendRedirect("http://localhost:5173/checkout/fail");
        }
    }

    @PostMapping("/ipn")
    public ResponseEntity<?> momoIPN(@RequestBody Map<String, String> params) {
        if (!moMoService.verifySignature(params)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Sai chu ky bao mat!"));
        }

        String resultCode = params.get("resultCode");
        String orderIdRaw = params.get("orderId");

        if (orderIdRaw != null && orderIdRaw.contains("_")) {
            Long actualOrderId = Long.parseLong(orderIdRaw.split("_")[0]);

            if ("0".equals(resultCode)) {
                syncOrderPayment(actualOrderId, "PAID", "CONFIRMED", "MoMo IPN xac nhan thanh toan thanh cong, tu dong xac nhan don");
                Map<String, Object> paymentEvent = new HashMap<>();
                paymentEvent.put("orderId", actualOrderId);
                paymentEvent.put("paymentStatus", "PAID");
                paymentEvent.put("status", "CONFIRMED");
                paymentEvent.put("reason", "MoMo da thanh toan thanh cong, he thong tu dong xac nhan don");

                kafkaTemplate.send("payment-events", paymentEvent);
            } else {
                syncOrderPayment(actualOrderId, "FAILED", "PAYMENT_FAILED", "MoMo IPN bao thanh toan that bai");
            }
        }

        return ResponseEntity.noContent().build();
    }

    private void syncOrderPayment(Long orderId, String paymentStatus, String status, String reason) {
        try {
            restTemplate.put(orderServiceBaseUrl + "/order/" + orderId + "/payment", Map.of(
                    "paymentStatus", paymentStatus,
                    "status", status,
                    "reason", reason
            ));
        } catch (Exception exception) {
            System.err.println("Khong the dong bo trang thai thanh toan cho don " + orderId + ": " + exception.getMessage());
        }
    }
}
