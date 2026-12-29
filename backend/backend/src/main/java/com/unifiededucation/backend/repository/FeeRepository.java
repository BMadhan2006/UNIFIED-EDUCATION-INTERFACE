package com.unifiededucation.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Fee;

@Repository
public interface FeeRepository
        extends JpaRepository<Fee, Long> {

    List<Fee> findByStudentId(String studentId);

    List<Fee> findByStudentIdOrderBySemesterDesc(
            String studentId);

    List<Fee> findByStudentIdAndSemester(
            String studentId, Integer semester);
}