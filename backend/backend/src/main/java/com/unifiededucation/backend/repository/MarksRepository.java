
package com.unifiededucation.backend.repository;

import java.util.List;
import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Marks;

@Repository
public interface MarksRepository
        extends JpaRepository<Marks, Long> {

    // Student and Parent Dashboard

    List<Marks> findByStudentId(String studentId);

    List<Marks> findByStudentIdOrderByCourseCodeAsc(
            String studentId);

    long countByStudentId(String studentId);

    // Staff Dashboard

    List<Marks> findByCourseCode(String courseCode);

    List<Marks> findByCourseCodeIn(
            Collection<String> courseCodes);

    List<Marks> findByCourseCodeInOrderByCourseCodeAsc(
            Collection<String> courseCodes);

    List<Marks> findByCourseCodeAndStudentId(
            String courseCode, String studentId);

    long countByCourseCode(String courseCode);
}
