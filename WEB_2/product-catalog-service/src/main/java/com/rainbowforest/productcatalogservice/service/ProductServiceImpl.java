package com.rainbowforest.productcatalogservice.service;

import com.rainbowforest.productcatalogservice.entity.Product;
import com.rainbowforest.productcatalogservice.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    @Autowired
    private ProductRepository productRepository;

    @Override
    @Cacheable(value = "products_v3", key = "'all'")
    public List<Product> getAllProduct() {
        return productRepository.findAll();
    }

    @Override
    @Cacheable(value = "products_v3", key = "'category_' + #category")
    public List<Product> getAllProductByCategory(String category) {
        return productRepository.findAllByCategory(category);
    }

    @Override
    public Product getProductById(Long id) {
        return productRepository.findById(id).orElse(null);
    }

    @Override
    public List<Product> getAllProductsByName(String name) {
        return productRepository.findAllByProductName(name);
    }

    @Override
    @CacheEvict(value = "products_v3", allEntries = true)
    public Product addProduct(Product product) {
        product.setAdminManaged(true);
        normalizeImages(product);
        return productRepository.save(product);
    }

    @Override
    @CacheEvict(value = "products_v3", allEntries = true)
    public Product updateProduct(Long id, Product productDetails) {
        Product product = productRepository.findById(id).orElse(null);
        if (product != null) {
            product.setProductName(productDetails.getProductName());
            product.setPrice(productDetails.getPrice());
            product.setOriginalPrice(productDetails.getOriginalPrice());
            product.setDiscription(productDetails.getDiscription());
            product.setCategory(productDetails.getCategory());
            product.setAvailability(productDetails.getAvailability());
            product.setImageUrl(productDetails.getImageUrl());
            if (productDetails.getImages() != null) {
                if (product.getImages() == null) {
                    product.setImages(productDetails.getImages());
                } else {
                    product.getImages().clear();
                    productDetails.getImages().forEach(product.getImages()::add);
                }
            }
            normalizeImages(product);
            return productRepository.save(product);
        }
        return null;
    }

    private void normalizeImages(Product product) {
        if (product.getImages() == null || product.getImages().isEmpty()) {
            if (product.getImageUrl() != null && !product.getImageUrl().isBlank()) {
                product.setImageUrls(List.of(product.getImageUrl()));
            }
            return;
        }
        for (int index = 0; index < product.getImages().size(); index++) {
            product.getImages().get(index).setProduct(product);
            product.getImages().get(index).setPrimary(index == 0);
        }
        String primaryUrl = product.getImages().get(0).getImageUrl();
        product.setImageUrl(primaryUrl == null ? "" : primaryUrl);
    }

    @Override
    @CacheEvict(value = "products_v3", allEntries = true)
    public void deleteProduct(Long productId) {
        productRepository.deleteById(productId);
    }

    @Override
    @Cacheable(value = "products_v3", key = "'adminManaged'")
    public List<Product> getAdminManagedProducts() {
        return productRepository.findAllByAdminManagedTrue();
    }
}
