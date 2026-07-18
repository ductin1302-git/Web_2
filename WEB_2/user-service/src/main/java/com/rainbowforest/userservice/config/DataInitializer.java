package com.rainbowforest.userservice.config;

import com.rainbowforest.userservice.entity.UserRole;
import com.rainbowforest.userservice.repository.UserRoleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRoleRepository userRoleRepository;

    @Override
    public void run(String... args) throws Exception {
        List<String> requiredRoles = Arrays.asList(
                "USER",
                "ADMIN",
                "SUPER_ADMIN",
                "STAFF",
                "CUSTOMER_CARE",
                "ORDER_STAFF",
                "INVENTORY_STAFF",
                "CONTENT_STAFF"
        );

        for (String roleName : requiredRoles) {
            if (userRoleRepository.findUserRoleByRoleName(roleName) == null) {
                UserRole role = new UserRole();
                role.setRoleName(roleName);
                userRoleRepository.save(role);
            }
        }
    }
}
