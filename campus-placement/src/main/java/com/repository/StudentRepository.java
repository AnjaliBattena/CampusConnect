
package com.anjali.campusplacement.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.anjali.campusplacement.entity.Student;

public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByEmail(String email);

}
