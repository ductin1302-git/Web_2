package com.rainbowforest.productcatalogservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import java.io.Serializable;

@Entity
@Table (name = "products")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Product implements Serializable {

    @Id
    @GeneratedValue (strategy = GenerationType.IDENTITY)
    private Long id;

    @Column (name = "product_name")
    @NotNull
    private String productName;

    @Column (name = "price")
    @NotNull
    private BigDecimal price;

    @Column (name = "original_price")
    private BigDecimal originalPrice;

    @Column(name = "discription", columnDefinition = "TEXT")
    private String discription;

    @Column (name = "category")
    @NotNull
    private String category;

    @Column (name = "availability")
    @NotNull
    private int availability;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column (name = "admin_managed")
    private Boolean adminManaged = false;

    @Column(name="product_status") private String status="ACTIVE";
    @Column(name="is_featured") private Boolean featured = false;
    @Column(name="is_new") private Boolean newProduct = false;
    @Column(name="is_best_seller") private Boolean bestSeller = false;

    @Column(name = "slug", unique = true)
    private String slug;

    @Column(name = "sku", unique = true)
    private String sku;

    @Column(name = "gender")
    private String gender;

    @Column(name = "material")
    private String material;

    @Column(name = "percent_discount")
    private Integer percentDiscount = 0;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ProductImage> images;

    @OneToMany(mappedBy="product",cascade=CascadeType.ALL,orphanRemoval=true)
    @JsonIgnore
    private List<ProductVariant> variants;

	public Product() {

	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getProductName() {
		return productName;
	}

	public void setProductName(String productName) {
		this.productName = productName;
	}

	public BigDecimal getPrice() {
		return price;
	}

	public void setPrice(BigDecimal price) {
		this.price = price;
	}

	public BigDecimal getOriginalPrice() {
		return originalPrice;
	}

	public void setOriginalPrice(BigDecimal originalPrice) {
		this.originalPrice = originalPrice;
	}

	public String getDiscription() {
		return discription;
	}

	public void setDiscription(String discription) {
		this.discription = discription;
	}

	public String getCategory() {
		return category;
	}

	public void setCategory(String category) {
		this.category = category;
	}

	public int getAvailability() {
		return availability;
	}

	public void setAvailability(int availability) {
		this.availability = availability;
	}

	public String getImageUrl() {
		return imageUrl;
	}

	public void setImageUrl(String imageUrl) {
		this.imageUrl = imageUrl;
	}

	public boolean isAdminManaged() {
		return Boolean.TRUE.equals(adminManaged);
	}

	public void setAdminManaged(Boolean adminManaged) {
		this.adminManaged = adminManaged;
	}

    public String getStatus(){return status;} public void setStatus(String v){status=v;}
    public boolean isFeatured(){return Boolean.TRUE.equals(featured);} public void setFeatured(Boolean v){featured=v;}
    public boolean isNewProduct(){return Boolean.TRUE.equals(newProduct);} public void setNewProduct(Boolean v){newProduct=v;}
    public boolean isBestSeller(){return Boolean.TRUE.equals(bestSeller);} public void setBestSeller(Boolean v){bestSeller=v;}
    public List<ProductVariant> getVariants(){return variants;}
    public void setVariants(List<ProductVariant> values){variants=values;if(values!=null)values.forEach(v->v.setProduct(this));}

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getMaterial() { return material; }
    public void setMaterial(String material) { this.material = material; }

    public Integer getPercentDiscount() { return percentDiscount; }
    public void setPercentDiscount(Integer percentDiscount) { this.percentDiscount = percentDiscount; }

    public List<ProductImage> getImages() { return images; }
    public void setImages(List<ProductImage> images) { this.images = images; if(images!=null) images.forEach(i->i.setProduct(this)); }

    @JsonProperty("imageUrls")
    public List<String> getImageUrls() {
        if (images == null || images.isEmpty()) {
            return imageUrl == null || imageUrl.isBlank() ? List.of() : List.of(imageUrl);
        }
        return images.stream().map(ProductImage::getImageUrl).filter(url -> url != null && !url.isBlank()).toList();
    }

    @JsonProperty("imageUrls")
    public void setImageUrls(List<String> imageUrls) {
        if (imageUrls == null) return;
        List<String> cleaned = imageUrls.stream().filter(url -> url != null && !url.isBlank()).distinct().toList();
        List<ProductImage> nextImages = new ArrayList<>();
        for (int index = 0; index < cleaned.size(); index++) {
            ProductImage image = new ProductImage();
            image.setImageUrl(cleaned.get(index));
            image.setPrimary(index == 0);
            nextImages.add(image);
        }
        setImages(nextImages);
        this.imageUrl = cleaned.isEmpty() ? "" : cleaned.get(0);
    }

	@JsonProperty("name")
	public String getName() {
		return productName;
	}

	@JsonProperty("name")
	public void setName(String name) {
		this.productName = name;
	}

	@JsonProperty("description")
	public String getDescription() {
		return discription;
	}

	@JsonProperty("description")
	public void setDescription(String description) {
		this.discription = description;
	}

	@JsonProperty("quantity")
	public int getQuantity() {
		return availability;
	}

	@JsonProperty("quantity")
	public void setQuantity(int quantity) {
		this.availability = quantity;
	}

	@JsonProperty("categoryId")
	public String getCategoryId() {
		return category;
	}

	@JsonProperty("categoryId")
	public void setCategoryId(String categoryId) {
		this.category = categoryId;
	}
}
