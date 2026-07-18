package com.rainbowforest.orderservice.config;

import com.rainbowforest.orderservice.domain.ShippingMethod;
import com.rainbowforest.orderservice.domain.StoreLocation;
import com.rainbowforest.orderservice.repository.ShippingMethodRepository;
import com.rainbowforest.orderservice.repository.StoreLocationRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class CommerceDataInitializer implements ApplicationRunner {
    private final StoreLocationRepository stores;
    private final ShippingMethodRepository methods;

    public CommerceDataInitializer(StoreLocationRepository stores, ShippingMethodRepository methods) {
        this.stores = stores;
        this.methods = methods;
    }

    public void run(ApplicationArguments args) {
        if (stores.count() == 0) {
            stores.saveAll(List.of(
                    store("SportZone Nguyễn Huệ - Quận 1", "Quận 1", "120 Nguyễn Huệ, Quận 1, TP.HCM"),
                    store("SportZone Landmark 81 - Bình Thạnh", "Bình Thạnh", "Tầng B1 Landmark 81, Bình Thạnh, TP.HCM"),
                    store("SportZone Phan Xích Long - Phú Nhuận", "Phú Nhuận", "85 Phan Xích Long, Phú Nhuận, TP.HCM")
            ));
        }
        if (methods.count() == 0) {
            methods.saveAll(List.of(
                    method("express", "Giao nhanh trong ngày", 30000, "30 - 45 phút"),
                    method("standard", "Giao tiêu chuẩn", 15000, "60 - 90 phút")
            ));
        }
    }

    private StoreLocation store(String name, String district, String address) {
        StoreLocation store = new StoreLocation();
        store.setName(name);
        store.setDistrict(district);
        store.setAddress(address);
        return store;
    }

    private ShippingMethod method(String id, String name, long fee, String eta) {
        ShippingMethod method = new ShippingMethod();
        method.setId(id);
        method.setName(name);
        method.setFee(BigDecimal.valueOf(fee));
        method.setEta(eta);
        return method;
    }
}
