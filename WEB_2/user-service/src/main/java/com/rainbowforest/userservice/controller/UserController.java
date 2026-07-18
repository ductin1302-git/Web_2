package com.rainbowforest.userservice.controller;

import com.rainbowforest.userservice.entity.User;
import com.rainbowforest.userservice.entity.UserAddress;
import com.rainbowforest.userservice.entity.UserDetails;
import com.rainbowforest.userservice.entity.Notification;
import com.rainbowforest.userservice.http.header.HeaderGenerator;
import com.rainbowforest.userservice.repository.NotificationRepository;
import com.rainbowforest.userservice.repository.UserAddressRepository;
import com.rainbowforest.userservice.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import com.rainbowforest.userservice.entity.UserRole;
import com.rainbowforest.userservice.repository.UserRoleRepository;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.util.Locale;
import com.rainbowforest.userservice.service.EmailService;

@RestController
public class UserController {

    @Autowired
    private UserService userService;
    
    @Autowired
    private HeaderGenerator headerGenerator;
    
    @Autowired
    private EmailService emailService;

    @Autowired
    private UserAddressRepository userAddressRepository;

    @Autowired
    private UserRoleRepository userRoleRepository;

    @Autowired
    private NotificationRepository notificationRepository;
    
    @GetMapping (value = "/users")
    public ResponseEntity<List<User>> getAllUsers(){
        List<User> users =  userService.getAllUsers();
        if(!users.isEmpty()) {
        	return new ResponseEntity<List<User>>(
        		users,
        		headerGenerator.getHeadersForSuccessGetMethod(),
        		HttpStatus.OK);
        }
        return new ResponseEntity<List<User>>(
        		headerGenerator.getHeadersForError(),
        		HttpStatus.NOT_FOUND);
    }

    @GetMapping (value = "/users", params = "name")
    public ResponseEntity<User> getUserByName(@RequestParam("name") String userName){
    	User user = userService.getUserByName(userName);
    	if(user != null) {
    		return new ResponseEntity<User>(
    				user,
    				headerGenerator.
    				getHeadersForSuccessGetMethod(),
    				HttpStatus.OK);
    	}
        return new ResponseEntity<User>(
        		headerGenerator.getHeadersForError(),
        		HttpStatus.NOT_FOUND);
    }

    @GetMapping (value = "/users/{id}")
    public ResponseEntity<User> getUserById(@PathVariable("id") Long id){
        User user = userService.getUserById(id);
        if(user != null) {
    		return new ResponseEntity<User>(
    				user,
    				headerGenerator.
    				getHeadersForSuccessGetMethod(),
    				HttpStatus.OK);
    	}
        return new ResponseEntity<User>(
        		headerGenerator.getHeadersForError(),
        		HttpStatus.NOT_FOUND);
    }

    @PostMapping (value = "/users")
    public ResponseEntity<User> addUser(@RequestBody User user, HttpServletRequest request){
    	if(user != null)
    		try {
    			userService.saveUser(user);
    			return new ResponseEntity<User>(
    					user,
    					headerGenerator.getHeadersForSuccessPostMethod(request, user.getId()),
    					HttpStatus.CREATED);
    		}catch (Exception e) {
    			e.printStackTrace();
    			return new ResponseEntity<User>(HttpStatus.INTERNAL_SERVER_ERROR);
		}
    	return new ResponseEntity<User>(HttpStatus.BAD_REQUEST);
    }

    @DeleteMapping(value = "/users/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable("id") Long id) {
        User user = userService.getUserById(id);
        if (user != null) {
            try {
                userService.deleteUser(id);
                return new ResponseEntity<Void>(
                        headerGenerator.getHeadersForSuccessGetMethod(),
                        HttpStatus.OK);
            } catch (Exception e) {
                e.printStackTrace();
                return new ResponseEntity<Void>(
                        headerGenerator.getHeadersForError(),
                        HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
        return new ResponseEntity<Void>(headerGenerator.getHeadersForError(), HttpStatus.NOT_FOUND);
    }

    @PutMapping(value = "/users/{id}/role")
    public ResponseEntity<User> updateUserRole(@PathVariable("id") Long id, @RequestBody Map<String, String> body) {
        User user = userService.getUserById(id);
        if (user == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        String roleName = normalizeRoleName(body.get("roleName"));
        if (roleName != null) {
            UserRole role = userRoleRepository.findUserRoleByRoleName(roleName);
            if (role != null) {
                user.setRole(role);
                userService.updateUser(user);
                return new ResponseEntity<>(user, HttpStatus.OK);
            }
        }
        return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
    }

    @PutMapping(value = "/users/{id}/password")
    public ResponseEntity<Map<String, String>> changePassword(@PathVariable("id") Long id, @RequestBody Map<String, String> body) {
        try {
            userService.changePassword(id, body.get("currentPassword"), body.get("newPassword"));
            notifyPasswordChanged(id, false);
            return ResponseEntity.ok(Map.of("message", "Đổi mật khẩu thành công"));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(Map.of("message", exception.getMessage()));
        }
    }

    @PutMapping(value = "/users/{id}/profile")
    public ResponseEntity<?> updateProfile(@PathVariable("id") Long id, @RequestBody Map<String, String> body) {
        User user = userService.getUserById(id);
        if (user == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

        UserDetails details = user.getUserDetails();
        if (details == null) {
            details = new UserDetails();
            user.setUserDetails(details);
        }

        String firstName = safe(body.get("firstName"));
        String lastName = safe(body.get("lastName"));
        String email = safe(body.get("email"));
        if (firstName.isBlank() || lastName.isBlank() || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng nhập đầy đủ họ, tên và email"));
        }

        details.setFirstName(firstName);
        details.setLastName(lastName);
        details.setEmail(email);
        details.setPhoneNumber(safe(body.get("phoneNumber")));
        details.setGender(safe(body.get("gender")));
        String birthDate = safe(body.get("birthDate"));
        details.setBirthDate(birthDate.isBlank() ? null : LocalDate.parse(birthDate));
        details.setStreet(safe(body.get("street")));
        details.setLocality(safe(body.get("locality")));
        details.setCountry(safe(body.get("country")));

        return ResponseEntity.ok(userService.updateUser(user));
    }

    private String normalizeRoleName(String roleName) {
        if (roleName == null) return null;
        String normalized = roleName.trim().toUpperCase();
        return normalized.startsWith("ROLE_") ? normalized.substring(5) : normalized;
    }

    private String safe(String value) {
        return value == null ? "" : value.trim();
    }

    @GetMapping(value = "/users/{id}/addresses")
    public ResponseEntity<List<UserAddress>> getUserAddresses(@PathVariable("id") Long id) {
        if (userService.getUserById(id) == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(userAddressRepository.findByUserIdOrderByIsDefaultDescIdDesc(id), HttpStatus.OK);
    }

    @PostMapping(value = "/users/{id}/addresses")
    public ResponseEntity<UserAddress> addUserAddress(@PathVariable("id") Long id, @RequestBody UserAddress address) {
        User user = userService.getUserById(id);
        if (user == null || address == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        address.setId(null);
        address.setUser(user);
        normalizeDefaultAddress(id, address);
        return new ResponseEntity<>(userAddressRepository.save(address), HttpStatus.CREATED);
    }

    @PutMapping(value = "/users/{id}/addresses/{addressId}")
    public ResponseEntity<UserAddress> updateUserAddress(@PathVariable("id") Long id, @PathVariable("addressId") Long addressId, @RequestBody UserAddress input) {
        UserAddress address = userAddressRepository.findByIdAndUserId(addressId, id).orElse(null);
        if (address == null || input == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        address.setLabel(input.getLabel());
        address.setName(input.getName());
        address.setPhone(input.getPhone());
        address.setAddress(input.getAddress());
        address.setDistrict(input.getDistrict());
        address.setDefault(input.isDefault());
        normalizeDefaultAddress(id, address);
        return new ResponseEntity<>(userAddressRepository.save(address), HttpStatus.OK);
    }

    @DeleteMapping(value = "/users/{id}/addresses/{addressId}")
    public ResponseEntity<Void> deleteUserAddress(@PathVariable("id") Long id, @PathVariable("addressId") Long addressId) {
        UserAddress address = userAddressRepository.findByIdAndUserId(addressId, id).orElse(null);
        if (address == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        boolean wasDefault = address.isDefault();
        userAddressRepository.delete(address);
        if (wasDefault) {
            List<UserAddress> remaining = userAddressRepository.findByUserIdOrderByIsDefaultDescIdDesc(id);
            if (!remaining.isEmpty()) {
                UserAddress nextDefault = remaining.get(0);
                nextDefault.setDefault(true);
                userAddressRepository.save(nextDefault);
            }
        }
        return new ResponseEntity<>(HttpStatus.OK);
    }

    private void normalizeDefaultAddress(Long userId, UserAddress selected) {
        List<UserAddress> addresses = userAddressRepository.findByUserIdOrderByIsDefaultDescIdDesc(userId);
        if (selected.isDefault() || addresses.isEmpty()) {
            for (UserAddress item : addresses) {
                if (selected.getId() == null || !item.getId().equals(selected.getId())) {
                    item.setDefault(false);
                    userAddressRepository.save(item);
                }
            }
            selected.setDefault(true);
        }
    }

    @GetMapping(value = "/users/{id}/wishlist")
    public ResponseEntity<java.util.Set<Long>> getWishlist(@PathVariable("id") Long id) {
        User user = userService.getUserById(id);
        if (user != null) {
            return new ResponseEntity<>(user.getWishlist(), HttpStatus.OK);
        }
        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }

    @PostMapping(value = "/users/{id}/wishlist/{productId}")
    public ResponseEntity<java.util.Set<Long>> addToWishlist(@PathVariable("id") Long id, @PathVariable("productId") Long productId) {
        User user = userService.getUserById(id);
        if (user != null) {
            user.getWishlist().add(productId);
            try {
                userService.saveUser(user);
                return new ResponseEntity<>(user.getWishlist(), HttpStatus.OK);
            } catch (Exception e) {
                e.printStackTrace();
                return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }

    @DeleteMapping(value = "/users/{id}/wishlist/{productId}")
    public ResponseEntity<java.util.Set<Long>> removeFromWishlist(@PathVariable("id") Long id, @PathVariable("productId") Long productId) {
        User user = userService.getUserById(id);
        if (user != null) {
            user.getWishlist().remove(productId);
            try {
                userService.saveUser(user);
                return new ResponseEntity<>(user.getWishlist(), HttpStatus.OK);
            } catch (Exception e) {
                e.printStackTrace();
                return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }

    @PostMapping("/users/send-invoice")
    public ResponseEntity<Void> sendInvoice(@RequestBody Map<String, Object> event) {
        Long userId = toLong(event.get("userId"));
        if (userId != null) {
            createOrderNotification(userId, event);
        }

        String email = value(event, "email");
        if (email == null || email.isBlank() || !email.contains("@")) {
            return new ResponseEntity<>(HttpStatus.OK);
        }

        try {
            String eventType = value(event, "eventType");
            String subject = "ORDER_CREATED".equals(eventType)
                    ? "Đặt hàng thành công - " + value(event, "orderCode")
                    : ("ITEM_ISSUE_REPORTED".equals(eventType) ? "Sự cố đơn hàng: Báo thiếu món - " + value(event, "orderCode") : "Cập nhật đơn hàng - " + value(event, "orderCode"));
            
            String htmlBody = buildHtmlBody(event);
            emailService.sendEmail(email, subject, htmlBody);
            return new ResponseEntity<>(HttpStatus.OK);
        } catch (Exception e) {
            e.printStackTrace();
            return new ResponseEntity<>(HttpStatus.OK);
        }
    }

    private void createOrderNotification(Long userId, Map<String, Object> event) {
        String eventType = value(event, "eventType");
        String orderCode = value(event, "orderCode");
        String status = statusLabel(value(event, "status"));
        String title;
        String message;
        String type = "ORDER";

        if ("ORDER_CREATED".equals(eventType)) {
            title = "Đặt hàng thành công";
            message = "Đơn hàng " + orderCode + " đã được ghi nhận. SportZone sẽ cập nhật trạng thái cho bạn tại đây.";
        } else if ("ITEM_ISSUE_REPORTED".equals(eventType)) {
            title = "Đơn hàng cần bạn xác nhận";
            message = "Đơn hàng " + orderCode + " có sản phẩm cần xử lý. Vui lòng xem chi tiết để chọn phương án tiếp tục.";
            type = "ORDER_ALERT";
        } else {
            title = "Cập nhật đơn hàng";
            message = "Đơn hàng " + orderCode + " hiện đang ở trạng thái: " + status + ".";
        }

        saveNotification(userId, title, message, type, "/orders", "Xem đơn hàng", null,
                "{\"orderCode\":\"" + escapeJson(orderCode) + "\",\"eventType\":\"" + escapeJson(eventType) + "\"}");
    }

    private void notifyPasswordChanged(Long userId, boolean byResetFlow) {
        User user = userService.getUserById(userId);
        String title = "Mật khẩu đã được thay đổi";
        String message = byResetFlow
                ? "Mật khẩu tài khoản SportZone của bạn vừa được đặt lại bằng mã OTP."
                : "Mật khẩu tài khoản SportZone của bạn vừa được thay đổi thành công.";
        saveNotification(userId, title, message, "ACCOUNT", "/profile?tab=settings", "Kiểm tra tài khoản", null, null);

        String email = user != null && user.getUserDetails() != null ? user.getUserDetails().getEmail() : null;
        if (email != null && email.contains("@")) {
            try {
                emailService.sendEmail(email, title, buildSecurityEmail(user, message));
            } catch (Exception ignored) {
            }
        }
    }

    private void saveNotification(Long userId, String title, String message, String type, String linkUrl, String actionText, String imageUrl, String metadata) {
        if (userId == null) {
            return;
        }
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setLinkUrl(linkUrl);
        notification.setActionText(actionText);
        notification.setImageUrl(imageUrl);
        notification.setMetadata(metadata);
        notificationRepository.save(notification);
    }

    private String buildSecurityEmail(User user, String message) {
        String name = user != null && user.getUserName() != null ? user.getUserName() : "Quý khách";
        return "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;background:#111;color:#f5f5f5;padding:24px;border-radius:12px'>"
                + "<h2 style='color:#ff6b00;margin-top:0'>SportZone</h2>"
                + "<p>Xin chào <strong>" + name + "</strong>,</p>"
                + "<p>" + message + "</p>"
                + "<p style='color:#aaa'>Nếu bạn không thực hiện thao tác này, vui lòng đăng nhập và đổi lại mật khẩu ngay hoặc liên hệ bộ phận hỗ trợ.</p>"
                + "</div>";
    }

    private String statusLabel(String status) {
        if (status == null) return "đang xử lý";
        return switch (status.toUpperCase()) {
            case "PENDING" -> "chờ xác nhận";
            case "PROCESSING" -> "đang xử lý";
            case "SHIPPING" -> "đang giao hàng";
            case "COMPLETED" -> "đã giao thành công";
            case "CANCELLED" -> "đã hủy";
            case "REFUNDED" -> "đã hoàn tiền";
            default -> status;
        };
    }

    private Long toLong(Object raw) {
        if (raw == null) return null;
        try {
            return Long.parseLong(String.valueOf(raw));
        } catch (Exception e) {
            return null;
        }
    }

    private String escapeJson(String value) {
        return value == null ? "" : value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private String buildHtmlBody(Map<String, Object> event) {
        NumberFormat nf = NumberFormat.getInstance(new Locale("vi", "VN"));
        String recipient = value(event, "recipientName");
        String orderCode = value(event, "orderCode");
        String status = value(event, "status");
        String total = formatMoney(event.get("total"), nf);
        String shipping = formatMoney(event.get("shippingFee"), nf);
        String discount = formatMoney(event.get("discount"), nf);

        StringBuilder html = new StringBuilder();
        html.append("<div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;'>");
        
        String eventType = value(event, "eventType");
        if ("ITEM_ISSUE_REPORTED".equals(eventType)) {
            html.append("<div style='background-color: #ff9800; padding: 20px; text-align: center; color: white;'>");
            html.append("<h2 style='margin: 0;'>Sự Cố Đơn Hàng</h2>");
            html.append("<p style='margin: 5px 0 0 0;'>Cửa hàng đã báo lỗi một món trong đơn hàng của bạn</p>");
            html.append("</div>");
            html.append("<div style='padding: 20px;'>");
            html.append("<p>Xin chào <strong>").append(recipient).append("</strong>,</p>");
            html.append("<p>Rất tiếc, cửa hàng đã báo lỗi một số món trong đơn hàng <strong>").append(orderCode).append("</strong> của bạn.</p>");
            html.append("<p style='background: #fff3cd; padding: 10px; border-left: 4px solid #ffc107;'><strong>Vui lòng đăng nhập vào website và vào mục Lịch sử mua hàng để xác nhận tiếp tục mua các món còn lại hoặc hủy toàn bộ đơn.</strong></p>");
        } else {
            html.append("<div style='background-color: #e30613; padding: 20px; text-align: center; color: white;'>");
            html.append("<h2 style='margin: 0;'>Xác Nhận Đơn Hàng</h2>");
            html.append("<p style='margin: 5px 0 0 0;'>Cảm ơn bạn đã mua sắm tại Highlands Coffee</p>");
            html.append("</div>");
            html.append("<div style='padding: 20px;'>");
            html.append("<p>Xin chào <strong>").append(recipient).append("</strong>,</p>");
            html.append("<p>Đơn hàng <strong>").append(orderCode).append("</strong> của bạn hiện đang ở trạng thái: <span style='color: #e30613; font-weight: bold;'>").append(status).append("</span>.</p>");
        }
        
        html.append("<h3 style='border-bottom: 2px solid #eee; padding-bottom: 10px;'>Chi tiết đơn hàng</h3>");
        html.append("<table style='width: 100%; border-collapse: collapse; margin-bottom: 20px;'>");
        html.append("<thead><tr style='background-color: #f9f9f9; text-align: left;'>");
        html.append("<th style='padding: 10px; border: 1px solid #ddd;'>Sản phẩm</th>");
        html.append("<th style='padding: 10px; border: 1px solid #ddd; text-align: center;'>SL</th>");
        html.append("<th style='padding: 10px; border: 1px solid #ddd; text-align: right;'>Đơn giá</th>");
        html.append("<th style='padding: 10px; border: 1px solid #ddd; text-align: right;'>Thành tiền</th>");
        html.append("</tr></thead><tbody>");

        if (event.get("items") instanceof List) {
            List<Map<String, Object>> items = (List<Map<String, Object>>) event.get("items");
            for (Map<String, Object> item : items) {
                String name = value(item, "productName") + (item.get("size") != null ? " (" + item.get("size") + ")" : "");
                String qty = value(item, "quantity");
                String price = formatMoney(item.get("unitPrice"), nf);
                String sub = formatMoney(item.get("subTotal"), nf);
                
                html.append("<tr>");
                html.append("<td style='padding: 10px; border: 1px solid #ddd;'>").append(name).append("</td>");
                html.append("<td style='padding: 10px; border: 1px solid #ddd; text-align: center;'>").append(qty).append("</td>");
                html.append("<td style='padding: 10px; border: 1px solid #ddd; text-align: right;'>").append(price).append(" đ</td>");
                html.append("<td style='padding: 10px; border: 1px solid #ddd; text-align: right; font-weight: bold;'>").append(sub).append(" đ</td>");
                html.append("</tr>");
            }
        }

        html.append("</tbody></table>");
        
        html.append("<table style='width: 100%; border-collapse: collapse;'>");
        html.append("<tr><td style='padding: 5px 0; text-align: right;'>Phí vận chuyển:</td><td style='padding: 5px 0; text-align: right; width: 120px;'>").append(shipping).append(" đ</td></tr>");
        html.append("<tr><td style='padding: 5px 0; text-align: right;'>Giảm giá:</td><td style='padding: 5px 0; text-align: right; color: #28a745;'>-").append(discount).append(" đ</td></tr>");
        html.append("<tr><td style='padding: 10px 0; text-align: right; font-weight: bold; font-size: 1.1em; border-top: 1px solid #ddd;'>Tổng thanh toán:</td><td style='padding: 10px 0; text-align: right; font-weight: bold; font-size: 1.2em; color: #e30613; border-top: 1px solid #ddd;'>").append(total).append(" đ</td></tr>");
        html.append("</table>");
        
        html.append("<p style='margin-top: 30px; font-size: 0.9em; color: #666;'>Nếu bạn có bất kỳ câu hỏi nào, vui lòng liên hệ bộ phận hỗ trợ khách hàng của chúng tôi.</p>");
        html.append("</div></div>");
        
        return html.toString();
    }

    private String formatMoney(Object amount, NumberFormat nf) {
        if (amount == null) return "0";
        try {
            return nf.format(Double.parseDouble(amount.toString()));
        } catch (Exception e) {
            return "0";
        }
    }

    private String value(Map<String, Object> map, String key) {
        return map.get(key) == null ? "" : String.valueOf(map.get(key));
    }
}
