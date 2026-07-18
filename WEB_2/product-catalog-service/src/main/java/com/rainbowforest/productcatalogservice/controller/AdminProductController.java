package com.rainbowforest.productcatalogservice.controller;

import com.rainbowforest.productcatalogservice.entity.Product;
import com.rainbowforest.productcatalogservice.http.header.HeaderGenerator;
import com.rainbowforest.productcatalogservice.service.ProductService;
import com.rainbowforest.productcatalogservice.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;

import java.util.List;
import java.util.Map;
import com.rainbowforest.productcatalogservice.entity.ProductVariant;
import com.rainbowforest.productcatalogservice.repository.ProductVariantRepository;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/admin")
public class AdminProductController {

    @Autowired
    private ProductService productService;
    
    @Autowired
    private HeaderGenerator headerGenerator;

    @Autowired private ProductVariantRepository variantRepository;

    @Autowired private ProductRepository productRepository;

    @GetMapping(value = "/products")
    public ResponseEntity<List<Product>> getAdminProducts() {
        List<Product> products = productService.getAllProduct();
        return new ResponseEntity<>(
                products,
                headerGenerator.getHeadersForSuccessGetMethod(),
                HttpStatus.OK);
    }

    @GetMapping(value = "/products/page")
    public ResponseEntity<Page<Product>> getAdminProductsPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "id,desc") String sort) {
        String[] parts = sort.split(",", 2);
        String requestedField = parts.length > 0 ? parts[0] : "id";
        String direction = parts.length > 1 ? parts[1] : "desc";
        String sortField = switch (requestedField) {
            case "productName", "price", "availability", "category", "id" -> requestedField;
            default -> "id";
        };
        Sort.Direction sortDirection = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        PageRequest pageRequest = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(sortDirection, sortField));
        return ResponseEntity.ok(productRepository.searchAdminProducts(q == null ? "" : q.trim(), pageRequest));
    }

    @PostMapping(value = "/products")
    public ResponseEntity<?> addProduct(@RequestBody Product product, HttpServletRequest request){
    	if(product != null) {
    		try {
                validateProduct(product);
    			productService.addProduct(product);
    	        return new ResponseEntity<Product>(
    	        		product,
    	        		headerGenerator.getHeadersForSuccessPostMethod(request, product.getId()),
    	        		HttpStatus.CREATED);
    		}catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    		}catch (Exception e) {
				e.printStackTrace();
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("message", "Không thêm được sản phẩm. Vui lòng kiểm tra dữ liệu và thử lại."));
			}
    	}
    	return ResponseEntity.badRequest().body(Map.of("message", "Dữ liệu sản phẩm không hợp lệ"));
    }
    
    @PutMapping(value = "/products/{id}")
    public ResponseEntity<?> updateProduct(@PathVariable("id") Long id, @RequestBody Product product, HttpServletRequest request) {
    	if(product != null) {
    		try {
                validateProduct(product);
    			Product updatedProduct = productService.updateProduct(id, product);
    			if (updatedProduct != null) {
    				return new ResponseEntity<Product>(
    						updatedProduct,
    						headerGenerator.getHeadersForSuccessGetMethod(),
    						HttpStatus.OK);
    			}
    			return new ResponseEntity<Product>(
    					headerGenerator.getHeadersForError(),
    					HttpStatus.NOT_FOUND);
    		} catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    		} catch (Exception e) {
				e.printStackTrace();
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("message", "Không cập nhật được sản phẩm. Vui lòng kiểm tra dữ liệu và thử lại."));
			}
    	}
    	return ResponseEntity.badRequest().body(Map.of("message", "Dữ liệu sản phẩm không hợp lệ"));
    }

    private void validateProduct(Product product) {
        if (product.getProductName() == null || product.getProductName().trim().isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập tên sản phẩm");
        }
        if (product.getPrice() == null || product.getPrice().signum() <= 0) {
            throw new IllegalArgumentException("Vui lòng nhập giá bán hợp lệ");
        }
        if (product.getCategory() == null || product.getCategory().trim().isBlank()) {
            throw new IllegalArgumentException("Vui lòng chọn danh mục");
        }
        if (product.getAvailability() < 0) {
            throw new IllegalArgumentException("Tồn kho không được âm");
        }
        if ((product.getImageUrl() == null || product.getImageUrl().trim().isBlank()) && product.getImageUrls().isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn ít nhất một ảnh sản phẩm");
        }
    }

    @DeleteMapping(value = "/products/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable("id") Long id){
    	Product product = productService.getProductById(id);
    	if(product != null) {
    		try {
    			productService.deleteProduct(id);
    	        return new ResponseEntity<Void>(
    	        		headerGenerator.getHeadersForSuccessGetMethod(),
    	        		HttpStatus.OK);
    		}catch (Exception e) {
				e.printStackTrace();
     	        return new ResponseEntity<Void>(
    	        		headerGenerator.getHeadersForError(),
    	        		HttpStatus.INTERNAL_SERVER_ERROR);
			}
    	}
    	return new ResponseEntity<Void>(headerGenerator.getHeadersForError(), HttpStatus.NOT_FOUND);      
    }

    @GetMapping("/products/{id}/variants")
    public List<ProductVariant> variants(@PathVariable Long id){return variantRepository.findByProductIdOrderByPriceAsc(id);}

    @PutMapping("/products/{id}/variants")
    @Transactional
    public List<ProductVariant> saveVariants(@PathVariable Long id,@RequestBody List<ProductVariant> variants){
        Product product=productService.getProductById(id);
        if(product==null)throw new IllegalArgumentException("Không tìm thấy sản phẩm");
        variantRepository.deleteAll(variantRepository.findByProductIdOrderByPriceAsc(id));
        variantRepository.flush();
        variants.forEach(v->{v.setId(null);v.setProduct(product);if(v.getSku()==null||v.getSku().isBlank())v.setSku("P"+id+"-"+v.getName().toUpperCase());});
        return variantRepository.saveAll(variants);
    }
}
