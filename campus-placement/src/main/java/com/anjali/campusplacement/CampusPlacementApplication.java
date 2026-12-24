
package com.anjali.campusplacement;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.anjali.campusplacement.entity.User;
import com.anjali.campusplacement.repository.UserRepository;

@SpringBootApplication
public class CampusPlacementApplication {

    public static void main(String[] args) {
        SpringApplication.run(CampusPlacementApplication.class, args);
    }

    @Bean
    CommandLineRunner createAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:}") String adminEmail,
            @Value("${app.admin.password:}") String adminPassword,
            @Value("${app.admin.name:Administrator}") String adminName) {

        return args -> {
            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                return;
            }

            User admin = userRepository.findByEmail(adminEmail)
                    .orElseGet(User::new);

            admin.setName(adminName);
            admin.setEmail(adminEmail);
            admin.setRole("ADMIN");
            admin.setPassword(passwordEncoder.encode(adminPassword));

            userRepository.save(admin);
        };
    }
}
