
package com.anjali.campusplacement.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.anjali.campusplacement.entity.Placement;

public interface PlacementRepository extends JpaRepository<Placement, Long> {
}
