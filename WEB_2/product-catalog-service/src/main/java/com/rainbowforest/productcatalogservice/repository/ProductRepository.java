package com.rainbowforest.productcatalogservice.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.rainbowforest.productcatalogservice.entity.Product;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    public List<Product> findAllByCategory(String category);
    public List<Product> findAllByProductName(String name);
    public List<Product> findAllByAdminManagedTrue();

    @Query("""
            select p from Product p
            where (:q = '' or lower(p.productName) like lower(concat('%', :q, '%'))
                or lower(p.category) like lower(concat('%', :q, '%'))
                or lower(p.discription) like lower(concat('%', :q, '%'))
                or lower(p.sku) like lower(concat('%', :q, '%')))
            """)
    Page<Product> searchAdminProducts(@Param("q") String q, Pageable pageable);
}
