package com.rainbowforest.userservice.service;

import java.util.List;

import com.rainbowforest.userservice.entity.User;

public interface UserService {
    List<User> getAllUsers();
    User getUserById(Long id);
    User getUserByName(String userName);
    User getUserByEmail(String email);
    User saveUser(User user);
    User updateUser(User user);
    void changePassword(Long userId, String currentPassword, String newPassword);
    void deleteUser(Long id);
}
