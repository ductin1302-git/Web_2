package com.rainbowforest.paymentservice.service;

import com.rainbowforest.paymentservice.config.MoMoConfig;
import org.apache.commons.codec.digest.HmacAlgorithms;
import org.apache.commons.codec.digest.HmacUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class MoMoService {
    private static final Logger log = LoggerFactory.getLogger(MoMoService.class);

    @Autowired
    private MoMoConfig moMoConfig;

    private final RestTemplate restTemplate = new RestTemplate();

    public String createPayment(Long orderId, Long amount, String orderInfo) {
        validateCreatePaymentInput(orderId, amount, orderInfo);
        validateConfig();

        String requestId = UUID.randomUUID().toString();
        String momoOrderId = orderId + "_" + System.currentTimeMillis();

        String rawSignature = "accessKey=" + moMoConfig.getAccessKey() +
                "&amount=" + amount +
                "&extraData=" +
                "&ipnUrl=" + moMoConfig.getIpnUrl() +
                "&orderId=" + momoOrderId +
                "&orderInfo=" + orderInfo +
                "&partnerCode=" + moMoConfig.getPartnerCode() +
                "&redirectUrl=" + moMoConfig.getRedirectUrl() +
                "&requestId=" + requestId +
                "&requestType=" + moMoConfig.getRequestType();

        String signature = new HmacUtils(HmacAlgorithms.HMAC_SHA_256, moMoConfig.getSecretKey()).hmacHex(rawSignature);

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("partnerCode", moMoConfig.getPartnerCode());
        requestBody.put("requestId", requestId);
        requestBody.put("amount", amount);
        requestBody.put("orderId", momoOrderId);
        requestBody.put("orderInfo", orderInfo);
        requestBody.put("redirectUrl", moMoConfig.getRedirectUrl());
        requestBody.put("ipnUrl", moMoConfig.getIpnUrl());
        requestBody.put("extraData", "");
        requestBody.put("requestType", moMoConfig.getRequestType());
        requestBody.put("signature", signature);
        requestBody.put("lang", "vi");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(moMoConfig.getEndpoint(), entity, Map.class);
            Map body = response.getBody();
            if (body != null && body.get("payUrl") != null) {
                return body.get("payUrl").toString();
            }
            throw new IllegalStateException("MoMo khong tra ve payUrl: " + body);
        } catch (RestClientResponseException e) {
            log.error("MoMo create payment failed with status {}: {}", e.getRawStatusCode(), e.getResponseBodyAsString(), e);
            throw new IllegalStateException("MoMo tu choi thanh toan: " + e.getResponseBodyAsString(), e);
        } catch (RestClientException e) {
            log.error("Cannot call MoMo create payment API", e);
            throw new IllegalStateException("Khong the ket noi MoMo: " + e.getMessage(), e);
        }
    }

    public boolean verifySignature(Map<String, String> params) {
        String rawSignature = "accessKey=" + moMoConfig.getAccessKey() +
                "&amount=" + params.getOrDefault("amount", "") +
                "&extraData=" + params.getOrDefault("extraData", "") +
                "&message=" + params.getOrDefault("message", "") +
                "&orderId=" + params.getOrDefault("orderId", "") +
                "&orderInfo=" + params.getOrDefault("orderInfo", "") +
                "&orderType=" + params.getOrDefault("orderType", "") +
                "&partnerCode=" + params.getOrDefault("partnerCode", "") +
                "&payType=" + params.getOrDefault("payType", "") +
                "&requestId=" + params.getOrDefault("requestId", "") +
                "&responseTime=" + params.getOrDefault("responseTime", "") +
                "&resultCode=" + params.getOrDefault("resultCode", "") +
                "&transId=" + params.getOrDefault("transId", "");

        String expectedSignature = new HmacUtils(HmacAlgorithms.HMAC_SHA_256, moMoConfig.getSecretKey()).hmacHex(rawSignature);
        return expectedSignature.equals(params.get("signature"));
    }

    private void validateCreatePaymentInput(Long orderId, Long amount, String orderInfo) {
        if (orderId == null) {
            throw new IllegalArgumentException("orderId khong hop le");
        }
        if (amount == null || amount <= 0) {
            throw new IllegalArgumentException("amount khong hop le");
        }
        if (isBlank(orderInfo)) {
            throw new IllegalArgumentException("orderInfo khong hop le");
        }
    }

    private void validateConfig() {
        if (isBlank(moMoConfig.getEndpoint())
                || isBlank(moMoConfig.getPartnerCode())
                || isBlank(moMoConfig.getAccessKey())
                || isBlank(moMoConfig.getSecretKey())
                || isBlank(moMoConfig.getRedirectUrl())
                || isBlank(moMoConfig.getIpnUrl())
                || isBlank(moMoConfig.getRequestType())) {
            throw new IllegalStateException("Thieu cau hinh MoMo. Kiem tra MOMO_ENDPOINT, MOMO_PARTNER_CODE, MOMO_ACCESS_KEY, MOMO_SECRET_KEY, MOMO_REDIRECT_URL, MOMO_IPN_URL, MOMO_REQUEST_TYPE.");
        }
        if (!isPublicHttpsUrl(moMoConfig.getRedirectUrl()) || !isPublicHttpsUrl(moMoConfig.getIpnUrl())) {
            log.warn("MoMo callback URLs are not public HTTPS. This is acceptable for local sandbox testing, but use ngrok/cloudflared for real MoMo return/IPN callbacks. redirectUrl={}, ipnUrl={}",
                    moMoConfig.getRedirectUrl(), moMoConfig.getIpnUrl());
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private boolean isPublicHttpsUrl(String value) {
        String normalized = value == null ? "" : value.trim().toLowerCase();
        return normalized.startsWith("https://")
                && !normalized.contains("localhost")
                && !normalized.contains("127.0.0.1");
    }
}
