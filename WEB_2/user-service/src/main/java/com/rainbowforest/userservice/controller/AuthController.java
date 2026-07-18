package com.rainbowforest.userservice.controller;

import com.rainbowforest.userservice.entity.Notification;
import com.rainbowforest.userservice.entity.User;
import com.rainbowforest.userservice.repository.NotificationRepository;
import com.rainbowforest.userservice.security.JwtTokenProvider;
import com.rainbowforest.userservice.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;
import java.time.LocalDateTime;

import com.rainbowforest.userservice.service.EmailService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Autowired
    private EmailService emailService;

    @Autowired
    private NotificationRepository notificationRepository;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
        User user = userService.getUserByName(loginRequest.getUsername());
        if (user == null) {
            user = userService.getUserByEmail(loginRequest.getUsername());
        }
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Tài khoản hoặc email không chính xác");
        }

        if (user.getActive() == 0) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Tài khoản đã bị khóa hoặc đã bị xóa");
        }

        if (!passwordEncoder.matches(loginRequest.getPassword(), user.getUserPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Mật khẩu không chính xác");
        }

        String role = user.getRole() != null ? user.getRole().getRoleName() : "ROLE_USER";
        String token = jwtTokenProvider.generateToken(user.getUserName(), role);

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("username", user.getUserName());
        response.put("role", role);
        response.put("userId", user.getId());

        return ResponseEntity.ok(response);
    }

    public static class LoginRequest {
        private String username;
        private String password;

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email == null || email.isEmpty()) {
            return ResponseEntity.badRequest().body("Email không được để trống");
        }

        User user = userService.getUserByEmail(email);
        if (user == null) {
            return ResponseEntity.badRequest().body("Không tìm thấy tài khoản với email này");
        }

        // Generate 6 digit OTP
        String otp = String.format("%06d", new Random().nextInt(999999));
        user.setResetOtp(otp);
        user.setResetOtpExpiry(LocalDateTime.now().plusMinutes(2)); // OTP valid for 2 minutes
        userService.updateUser(user);

        // Send Email
        String subject = "Mã OTP khôi phục mật khẩu từ SportZone";
        String userName = user.getUserName();
        if (user.getUserDetails() != null) {
            String firstName = user.getUserDetails().getFirstName() != null ? user.getUserDetails().getFirstName() : "";
            String lastName = user.getUserDetails().getLastName() != null ? user.getUserDetails().getLastName() : "";
            if (lastName.equals("Huynh") && firstName.equals("Phụ")) {
                // Fallback for old default test data
                userName = user.getUserName();
            } else {
                userName = (firstName + " " + lastName).trim();
                // If it's something like "Tí Huynh" from old data, we try to clean it if it was obviously an error, but let's just trim it.
                if (lastName.equals("Huynh") && !firstName.isEmpty()) {
                    userName = firstName;
                }
            }
        }
        if (userName == null || userName.isEmpty()) {
            userName = "Quý khách";
        }
        
        String htmlContent = "<div style=\"font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #444; padding: 20px; border-radius: 8px; background-color: #1a1a1a; color: #fff;\">"
                + "<div style=\"text-align: center; margin-bottom: 20px;\">"
                + "<h2 style=\"color: #FF6B00; margin: 0; font-size: 28px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px;\">SPORTZONE</h2>"
                + "<p style=\"color: #ccc; margin-top: 5px; font-size: 14px;\">Đánh thức đam mê thể thao của bạn</p>"
                + "<hr style=\"border: none; border-top: 2px solid #FF6B00; width: 100%; margin: 15px auto;\">"
                + "</div>"
                + "<div style=\"color: #eee; line-height: 1.6;\">"
                + "<p>Kính chào <strong>" + userName + "</strong>,</p>"
                + "<p>Chúng tôi đã nhận được yêu cầu khôi phục mật khẩu tài khoản của bạn tại <b>SportZone</b>. Dưới đây là mã xác thực OTP của bạn:</p>"
                + "<div style=\"text-align: center; margin: 30px 0;\">"
                + "<span style=\"display: inline-block; padding: 15px 40px; font-size: 32px; font-weight: 900; color: #FF6B00; border: 2px dashed #FF6B00; background-color: rgba(255,107,0,0.1); border-radius: 8px; letter-spacing: 8px;\">"
                + otp
                + "</span>"
                + "</div>"
                + "<p style=\"text-align: center; color: #aaa; font-size: 13px;\">Mã xác thực này có hiệu lực trong vòng 2 phút. Vui lòng không chia sẻ mã này với bất kỳ ai để bảo vệ tài khoản.</p>"
                + "</div>"
                + "<div style=\"margin-top: 40px; text-align: center; font-size: 12px; color: #666;\">"
                + "<p>Nếu bạn không yêu cầu khôi phục mật khẩu, vui lòng bỏ qua email này.</p>"
                + "<p>&copy; SportZone Việt Nam. All rights reserved.</p>"
                + "</div>"
                + "</div>";
        
        try {
            emailService.sendEmail(email, subject, htmlContent);
            return ResponseEntity.ok("Mã OTP đã được gửi đến email của bạn");
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Lỗi khi gửi email: " + e.getMessage());
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otp = request.get("otp");
        String newPassword = request.get("newPassword");

        if (email == null || otp == null || newPassword == null) {
            return ResponseEntity.badRequest().body("Vui lòng cung cấp đủ thông tin");
        }

        User user = userService.getUserByEmail(email);
        if (user == null) {
            return ResponseEntity.badRequest().body("Không tìm thấy tài khoản với email này");
        }

        if (user.getResetOtp() == null || !user.getResetOtp().equals(otp)) {
            return ResponseEntity.badRequest().body("Mã OTP không chính xác");
        }

        if (user.getResetOtpExpiry() == null || user.getResetOtpExpiry().isBefore(LocalDateTime.now())) {
            return ResponseEntity.badRequest().body("Mã OTP đã hết hạn");
        }

        // Reset password
        user.setUserPassword(passwordEncoder.encode(newPassword));
        user.setResetOtp(null);
        user.setResetOtpExpiry(null);
        userService.updateUser(user);
        notifyPasswordReset(user);

        return ResponseEntity.ok("Mật khẩu đã được cập nhật thành công");
    }

    private void notifyPasswordReset(User user) {
        if (user == null || user.getId() == null) {
            return;
        }
        Notification notification = new Notification();
        notification.setUserId(user.getId());
        notification.setTitle("Mật khẩu đã được đặt lại");
        notification.setMessage("Mật khẩu tài khoản SportZone của bạn vừa được đặt lại bằng mã OTP.");
        notification.setType("ACCOUNT");
        notification.setLinkUrl("/profile?tab=settings");
        notification.setActionText("Kiểm tra tài khoản");
        notificationRepository.save(notification);

        String email = user.getUserDetails() != null ? user.getUserDetails().getEmail() : null;
        if (email != null && email.contains("@")) {
            try {
                emailService.sendEmail(email, "Mật khẩu SportZone đã được đặt lại",
                        "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#111;color:#f5f5f5;padding:24px;border-radius:12px'>"
                                + "<h2 style='color:#ff6b00;margin-top:0'>SportZone</h2>"
                                + "<p>Xin chào <strong>" + user.getUserName() + "</strong>,</p>"
                                + "<p>Mật khẩu tài khoản của bạn vừa được đặt lại thành công.</p>"
                                + "<p style='color:#aaa'>Nếu bạn không thực hiện thao tác này, vui lòng liên hệ bộ phận hỗ trợ ngay.</p>"
                                + "</div>");
            } catch (Exception ignored) {
            }
        }
    }
}
