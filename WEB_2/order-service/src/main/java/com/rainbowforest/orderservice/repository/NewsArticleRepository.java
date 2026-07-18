package com.rainbowforest.orderservice.repository;

import com.rainbowforest.orderservice.domain.NewsArticle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NewsArticleRepository extends JpaRepository<NewsArticle, Long> {
    List<NewsArticle> findByActiveTrueOrderByCreatedAtDesc();
    List<NewsArticle> findAllByOrderByCreatedAtDesc();
}
