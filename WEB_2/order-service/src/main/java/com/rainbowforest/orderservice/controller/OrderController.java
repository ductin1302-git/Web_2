package com.rainbowforest.orderservice.controller;

import com.rainbowforest.orderservice.domain.Item;
import com.rainbowforest.orderservice.domain.Order;
import com.rainbowforest.orderservice.domain.User;
import com.rainbowforest.orderservice.feignclient.UserClient;
import com.rainbowforest.orderservice.http.header.HeaderGenerator;
import com.rainbowforest.orderservice.repository.OrderRepository;
import com.rainbowforest.orderservice.service.CartService;
import com.rainbowforest.orderservice.service.OrderService;
import com.rainbowforest.orderservice.service.CheckoutService;
import com.rainbowforest.orderservice.dto.CheckoutRequest;
import jakarta.validation.Valid;
import com.rainbowforest.orderservice.utilities.OrderUtilities;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Collections;

import jakarta.servlet.http.HttpServletRequest;

@RestController
public class OrderController {

    @Autowired
    private UserClient userClient;

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private CartService cartService;

    @Autowired
    private HeaderGenerator headerGenerator;

    @Autowired
    private KafkaTemplate<String, Object> kafkaTemplate;

    @Autowired
    private CheckoutService checkoutService;

    @PostMapping(value = "/orders/checkout")
    public ResponseEntity<Order> checkout(
            @Valid @RequestBody CheckoutRequest checkoutRequest,
            @RequestHeader("Idempotency-Key") String idempotencyKey) {
        return ResponseEntity.status(HttpStatus.CREATED).body(checkoutService.checkout(checkoutRequest, idempotencyKey));
    }
    
    @PostMapping(value = "/order/{userId}")
    public ResponseEntity<Order> saveOrder(
    		@PathVariable("userId") Long userId,
    		@RequestHeader(value = "Cart-Id") String cartId,
    		HttpServletRequest request){
    	
        List<Item> cart = cartService.getAllItemsFromCart(cartId);
        User user = userClient.getUserById(userId);   
        if(cart != null && !cart.isEmpty() && user != null) {
        	Order order = this.createOrder(cart, user);
        	try{
                orderService.saveOrder(order);
                cartService.deleteCart(cartId);

                // Gửi event Kafka
                java.util.concurrent.CompletableFuture.runAsync(() -> {
                    try {
                        Map<String, Object> orderEvent = new HashMap<>();
                        orderEvent.put("orderId", order.getId());
                        orderEvent.put("userId", userId);
                        orderEvent.put("total", order.getTotal());
                        orderEvent.put("status", order.getStatus());
                        kafkaTemplate.send("order-events", orderEvent);
                    } catch (Exception ke) {
                        System.err.println("Lỗi gửi Kafka event: " + ke.getMessage());
                    }
                });

                return new ResponseEntity<Order>(
                		order, 
                		headerGenerator.getHeadersForSuccessPostMethod(request, order.getId()),
                		HttpStatus.CREATED);
            }catch (Exception ex){
                ex.printStackTrace();
                return new ResponseEntity<Order>(
                		headerGenerator.getHeadersForError(),
                		HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
  
        return new ResponseEntity<Order>(
				headerGenerator.getHeadersForError(),
				HttpStatus.BAD_REQUEST);
    }
    
    @GetMapping(value = "/order")
    public ResponseEntity<List<Map<String, Object>>> getAllOrders() {
        List<Order> orders = orderService.getAllOrders();
        return new ResponseEntity<List<Map<String, Object>>>(orders.stream().map(this::orderPayload).toList(), headerGenerator.getHeadersForSuccessGetMethod(), HttpStatus.OK);
    }

    @GetMapping(value = "/order/page")
    public ResponseEntity<Page<Map<String, Object>>> getOrdersPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "") String status,
            @RequestParam(defaultValue = "id,desc") String sort) {
        String[] parts = sort.split(",", 2);
        String requestedField = parts.length > 0 ? parts[0] : "id";
        String direction = parts.length > 1 ? parts[1] : "desc";
        String sortField = switch (requestedField) {
            case "orderedDate", "createdAt", "total", "status", "orderCode" -> requestedField;
            default -> "id";
        };
        Sort.Direction sortDirection = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        PageRequest pageRequest = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(sortDirection, sortField));
        Page<Order> orders = orderRepository.searchAdminOrders(
                q == null ? "" : q.trim(),
                status == null || "ALL".equalsIgnoreCase(status) ? "" : status.trim(),
                pageRequest
        );
        return ResponseEntity.ok(orders.map(this::orderPayload));
    }

    @GetMapping(value = "/order/user/{userId}")
    public ResponseEntity<List<Map<String, Object>>> getOrdersByUserId(@PathVariable("userId") Long userId) {
        List<Order> orders = orderService.getOrdersByUserId(userId);
        return new ResponseEntity<List<Map<String, Object>>>(orders.stream().map(this::orderPayload).toList(), headerGenerator.getHeadersForSuccessGetMethod(), HttpStatus.OK);
    }

    @PutMapping(value = "/order/{orderId}/status")
    public ResponseEntity<Order> updateOrderStatus(@PathVariable("orderId") Long orderId, @RequestBody Map<String, String> statusMap) {
        Order order = checkoutService.changeStatus(orderId, statusMap.get("status"), statusMap.get("changedBy"), statusMap.get("reason"));
        return new ResponseEntity<Order>(order, headerGenerator.getHeadersForSuccessGetMethod(), HttpStatus.OK);
    }

    @PutMapping(value = "/order/{orderId}/payment")
    public ResponseEntity<Order> updatePaymentStatus(@PathVariable("orderId") Long orderId, @RequestBody Map<String, String> paymentMap) {
        Order order = checkoutService.applyPaymentResult(
                orderId,
                paymentMap.get("paymentStatus"),
                paymentMap.get("status"),
                paymentMap.get("reason")
        );
        return ResponseEntity.ok(order);
    }

    @PutMapping(value = "/order/{orderId}/cancel")
    public ResponseEntity<Order> cancelOrder(@PathVariable Long orderId, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(checkoutService.cancelByCustomer(orderId, Long.valueOf(body.get("userId")), body.get("reason")));
    }

    @GetMapping(value = "/order/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboard() {
        List<Order> orders = orderService.getAllOrders();
        
        List<Order> completedOrders = orders.stream()
                .filter(o -> "COMPLETED".equals(o.getStatus()))
                .toList();
                
        BigDecimal revenue = completedOrders.stream()
                .map(Order::getTotal).filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
                
        long pending = orders.stream().filter(order -> "PENDING_CONFIRMATION".equals(order.getStatus())).count();
        long completed = completedOrders.size();
        long cancelled = orders.stream().filter(order -> "CANCELLED".equals(order.getStatus()) || "REJECTED".equals(order.getStatus())).count();
        
        // Group revenue by date (last 7 days logic can be done on frontend, here we group all dates)
        Map<String, BigDecimal> revenueByDate = new HashMap<>();
        Map<String, Long> categorySales = new HashMap<>();

        for (Order o : completedOrders) {
            String dateStr = o.getOrderedDate() != null ? o.getOrderedDate().toString() : LocalDate.now().toString();
            revenueByDate.merge(dateStr, o.getTotal() != null ? o.getTotal() : BigDecimal.ZERO, BigDecimal::add);
            
            if (o.getItems() != null) {
                for (Item item : o.getItems()) {
                    // Try to guess category from product or use a generic "Other"
                    // Since Item doesn't store category, we will mock category logic or just group by productName for now if category is missing.
                    // Wait, Product is attached! Item has getProduct()
                    String category = (item.getProduct() != null && item.getProduct().getProductName() != null) 
                                        ? item.getProduct().getProductName() 
                                        : "Chưa phân loại";
                    categorySales.merge(category, (long) item.getQuantity(), Long::sum);
                }
            }
        }

        // Format for recharts
        List<Map<String, Object>> revenueData = new ArrayList<>();
        revenueByDate.forEach((date, rev) -> {
            revenueData.add(Map.of("date", date, "revenue", rev));
        });
        // Sort by date
        revenueData.sort((a, b) -> ((String) a.get("date")).compareTo((String) b.get("date")));

        List<Map<String, Object>> categoryData = new ArrayList<>();
        categorySales.forEach((cat, qty) -> {
            categoryData.add(Map.of("name", cat, "value", qty));
        });

        return ResponseEntity.ok(Map.of(
                "totalOrders", orders.size(),
                "pendingOrders", pending,
                "completedOrders", completed,
                "cancelledOrders", cancelled,
                "revenue", revenue,
                "revenueData", revenueData,
                "categoryData", categoryData
        ));
    }

    private Order createOrder(List<Item> cart, User user) {
        Order order = new Order();
        order.setItems(cart);
        order.setUser(user);
        order.setTotal(OrderUtilities.countTotalPrice(cart));
        order.setOrderedDate(LocalDate.now());
        order.setStatus("PAYMENT_EXPECTED");
        return order;
    }

    private Map<String, Object> orderPayload(Order order) {
        if (order == null) return Map.of();
        Map<String, Object> data = new HashMap<>();
        data.put("id", order.getId());
        data.put("orderCode", order.getOrderCode());
        data.put("orderedDate", order.getOrderedDate());
        data.put("createdAt", order.getCreatedAt());
        data.put("status", order.getStatus());
        data.put("total", money(order.getTotal()));
        data.put("totalAmount", money(order.getTotal()));
        data.put("subtotal", money(order.getSubtotal()));
        data.put("shippingFee", money(order.getShippingFee()));
        data.put("discount", money(order.getDiscount()));
        data.put("discountAmount", money(order.getDiscount()));
        data.put("voucherCode", text(order.getVoucherCode()));
        data.put("paymentStatus", text(order.getPaymentStatus()));
        data.put("paymentMethod", text(order.getPaymentMethod()));
        data.put("recipientName", text(order.getRecipientName()));
        data.put("customerName", text(order.getRecipientName()));
        data.put("phone", text(order.getPhone()));
        data.put("deliveryAddress", text(order.getDeliveryAddress()));
        data.put("shippingAddress", text(order.getDeliveryAddress()));
        data.put("district", text(order.getDistrict()));
        data.put("store", text(order.getStore()));
        data.put("shippingMethod", text(order.getShippingMethod()));
        data.put("note", text(order.getNote()));
        data.put("cancellationReason", text(order.getCancellationReason()));
        data.put("problemItemId", order.getProblemItemId());
        data.put("problemReason", text(order.getProblemReason()));
        data.put("user", userPayload(order.getUser()));
        data.put("userId", order.getUser() != null ? order.getUser().getId() : null);
        data.put("userName", order.getUser() != null ? text(order.getUser().getUserName()) : "");
        data.put("items", safeList(order.getItems()).stream().map(this::itemPayload).toList());
        data.put("statusHistory", safeList(order.getStatusHistory()).stream()
                .sorted(Comparator.comparing(h -> h.getChangedAt() == null ? java.time.LocalDateTime.MIN : h.getChangedAt()))
                .map(history -> {
                    Map<String, Object> h = new HashMap<>();
                    h.put("id", history.getId());
                    h.put("status", text(history.getStatus()));
                    h.put("changedBy", text(history.getChangedBy()));
                    h.put("reason", text(history.getReason()));
                    h.put("changedAt", history.getChangedAt());
                    return h;
                }).toList());
        return data;
    }

    private Map<String, Object> userPayload(User user) {
        if (user == null) return Map.of();
        Map<String, Object> data = new HashMap<>();
        data.put("id", user.getId());
        data.put("userName", text(user.getUserName()));
        if (user.getUserDetails() != null) {
            data.put("userDetails", Map.of("email", text(user.getUserDetails().getEmail())));
            data.put("email", text(user.getUserDetails().getEmail()));
        }
        return data;
    }

    private Map<String, Object> itemPayload(Item item) {
        if (item == null) return Map.of();
        Map<String, Object> data = new HashMap<>();
        data.put("id", item.getId());
        data.put("quantity", item.getQuantity());
        data.put("subTotal", money(item.getSubTotal()));
        data.put("subtotal", money(item.getSubTotal()));
        data.put("productNameSnapshot", text(item.getProductNameSnapshot()));
        data.put("productName", text(item.getProductNameSnapshot()));
        data.put("productImageUrl", text(item.getProductImageUrl()));
        data.put("imageUrl", text(item.getProductImageUrl()));
        data.put("size", text(item.getSize()));
        data.put("color", text(item.getColor()));
        data.put("variantId", item.getVariantId());
        data.put("sku", text(item.getSku()));
        data.put("unitPrice", money(item.getUnitPrice()));
        data.put("sourceProductId", item.getSourceProductId());
        data.put("productId", item.getSourceProductId() != null ? item.getSourceProductId() : (item.getProduct() != null ? item.getProduct().getId() : null));
        if (item.getProduct() != null) {
            data.put("product", Map.of(
                    "id", item.getProduct().getId(),
                    "productName", text(item.getProduct().getProductName()),
                    "name", text(item.getProduct().getProductName()),
                    "price", money(item.getProduct().getPrice())
            ));
        }
        return data;
    }

    private BigDecimal money(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String text(String value) {
        return value == null ? "" : value;
    }

    private <T> List<T> safeList(List<T> value) {
        return value == null ? Collections.emptyList() : value;
    }

    @GetMapping(value = "/order/active-product-check/{productId}")
    public ResponseEntity<Boolean> checkActiveProduct(@PathVariable("productId") Long productId) {
        List<Order> orders = orderService.getAllOrders();
        boolean isActive = orders.stream()
            .filter(o -> List.of("PENDING_CONFIRMATION", "CONFIRMED", "PREPARING", "SHIPPING").contains(o.getStatus()))
            .anyMatch(o -> o.getItems() != null && o.getItems().stream()
                .anyMatch(item -> 
                    (item.getSourceProductId() != null && item.getSourceProductId().equals(productId)) ||
                    (item.getProduct() != null && item.getProduct().getId() != null && item.getProduct().getId().equals(productId))
                )
            );
        return ResponseEntity.ok(isActive);
    }

    @GetMapping(value = "/order/pending-count")
    public ResponseEntity<Integer> getPendingCount() {
        List<Order> orders = orderService.getAllOrders();
        int count = (int) orders.stream()
            .filter(o -> "PENDING_CONFIRMATION".equals(o.getStatus()))
            .count();
        return ResponseEntity.ok(count);
    }

    @DeleteMapping(value = "/order/admin/{orderId}/items/{itemId}")
    public ResponseEntity<?> removeOrderItem(@PathVariable("orderId") Long orderId, @PathVariable("itemId") Long itemId, @RequestParam(name="reason", defaultValue="Lỗi sản phẩm") String reason) {
        try {
            Order updatedOrder = checkoutService.reportItemIssue(orderId, itemId, reason);
            return ResponseEntity.ok(updatedOrder);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Error: " + e.getMessage(), "cause", String.valueOf(e.getCause())));
        }
    }

    @PostMapping(value = "/order/user/{orderId}/resolve-issue")
    public ResponseEntity<?> resolveItemIssue(@PathVariable("orderId") Long orderId, @RequestParam("userId") Long userId, @RequestParam("action") String action) {
        try {
            Order updatedOrder = checkoutService.resolveItemIssue(orderId, userId, action);
            return ResponseEntity.ok(updatedOrder);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Error: " + e.getMessage()));
        }
    }

    @PutMapping(value = "/order/user/{orderId}/return")
    public ResponseEntity<Order> requestReturn(@PathVariable("orderId") Long orderId, @RequestBody Map<String, String> body) {
        String reason = body.get("reason");
        Order order = checkoutService.changeStatus(orderId, "RETURN_REQUESTED", "User", reason);
        return ResponseEntity.ok(order);
    }

    @PutMapping(value = "/order/admin/{orderId}/refund")
    public ResponseEntity<Order> approveRefund(@PathVariable("orderId") Long orderId, @RequestBody Map<String, String> body) {
        String adminName = body.get("adminName");
        Order order = checkoutService.changeStatus(orderId, "REFUNDED", adminName != null ? adminName : "Admin", "Đã hoàn tiền cho khách hàng");
        return ResponseEntity.ok(order);
    }
}
