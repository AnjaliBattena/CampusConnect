package com.anjali.campusplacement.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.anjali.campusplacement.entity.Company;

public interface CompanyRepository extends JpaRepository<Company, Long> {

}