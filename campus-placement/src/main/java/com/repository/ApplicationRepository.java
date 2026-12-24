
package com.anjali.campusplacement.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.anjali.campusplacement.entity.Application;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    List<Application> findByStudentEmail(String studentEmail);

    boolean existsByStudentEmailAndCompanyNameAndJobRole(
            String studentEmail,
            String companyName,
            String jobRole
    );
}
