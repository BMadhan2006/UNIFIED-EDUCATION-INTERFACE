
package com.unifiededucation.backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Enrollment;

@Repository
public interface EnrollmentRepository
        extends JpaRepository<Enrollment, Long> {

    // Existing Student and Parent Dashboard methods

    List<Enrollment> findByStudentId(String studentId);

    List<Enrollment> findByStudentIdAndStatusIgnoreCase(
            String studentId, String status);

    long countByStudentId(String studentId);

    long countByStudentIdAndStatusIgnoreCase(
            String studentId, String status);

    // Staff Dashboard methods

    List<Enrollment> findByCourseCode(String courseCode);

    List<Enrollment> findByCourseCodeAndStatusIgnoreCase(
            String courseCode, String status);

    List<Enrollment> findByCourseCodeInAndStatusIgnoreCase(
            Collection<String> courseCodes, String status);

    long countByCourseCodeAndStatusIgnoreCase(
            String courseCode, String status);

    boolean existsByCourseCodeAndStudentIdAndStatusIgnoreCase(
            String courseCode,
            String studentId,
            String status);
}
