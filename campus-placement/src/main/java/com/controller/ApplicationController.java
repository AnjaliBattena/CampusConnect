
package com.anjali.campusplacement.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.anjali.campusplacement.entity.Application;
import com.anjali.campusplacement.repository.ApplicationRepository;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "http://localhost:5173")
public class ApplicationController {

    private final ApplicationRepository applicationRepository;

    public ApplicationController(ApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<Application> getAllApplications() {
        return applicationRepository.findAll();
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public List<Application> getMyApplications(Authentication authentication) {
        return applicationRepository.findByStudentEmail(authentication.getName());
    }

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> applyForJob(
            @RequestBody Application application,
            Authentication authentication) {

        String studentEmail = authentication.getName();

        boolean alreadyApplied = applicationRepository
                .existsByStudentEmailAndCompanyNameAndJobRole(
                        studentEmail,
                        application.getCompanyName(),
                        application.getJobRole()
                );

        if (alreadyApplied) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "You have already applied for this job."));
        }

        application.setStudentEmail(studentEmail);
        application.setStatus("APPLIED");

        Application savedApplication = applicationRepository.save(application);

        return ResponseEntity.status(HttpStatus.CREATED).body(savedApplication);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Application updateStatus(
            @PathVariable Long id,
            @RequestBody Application application) {

        Application existing = applicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Application not found"));

        if (!existing.getStatus().equals(application.getStatus())) {
            existing.setStatus(application.getStatus());
            existing.setStatusUpdatedAt(LocalDateTime.now());
        }

        return applicationRepository.save(existing);
    }
}
