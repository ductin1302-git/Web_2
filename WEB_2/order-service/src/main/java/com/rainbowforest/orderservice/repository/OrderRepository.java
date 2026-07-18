package com.rainbowforest.orderservice.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.rainbowforest.orderservice.domain.Order;

import java.util.List;
import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserId(Long userId);
    Optional<Order> findByIdempotencyKey(String idempotencyKey);
    List<Order> findByPaymentMethodAndStatusInAndCreatedAtBefore(String paymentMethod, List<String> statuses, LocalDateTime createdAt);

    @Query(
        value = """
            select distinct o from Order o
            left join o.user u
            left join o.items i
            where (:q = '' or lower(o.orderCode) like lower(concat('%', :q, '%'))
                or lower(o.recipientName) like lower(concat('%', :q, '%'))
                or lower(o.phone) like lower(concat('%', :q, '%'))
                or lower(o.deliveryAddress) like lower(concat('%', :q, '%'))
                or lower(u.userName) like lower(concat('%', :q, '%'))
                or lower(i.productNameSnapshot) like lower(concat('%', :q, '%')))
              and (:status = '' or o.status = :status)
            """,
        countQuery = """
            select count(distinct o) from Order o
            left join o.user u
            left join o.items i
            where (:q = '' or lower(o.orderCode) like lower(concat('%', :q, '%'))
                or lower(o.recipientName) like lower(concat('%', :q, '%'))
                or lower(o.phone) like lower(concat('%', :q, '%'))
                or lower(o.deliveryAddress) like lower(concat('%', :q, '%'))
                or lower(u.userName) like lower(concat('%', :q, '%'))
                or lower(i.productNameSnapshot) like lower(concat('%', :q, '%')))
              and (:status = '' or o.status = :status)
            """
    )
    Page<Order> searchAdminOrders(@Param("q") String q, @Param("status") String status, Pageable pageable);
}
