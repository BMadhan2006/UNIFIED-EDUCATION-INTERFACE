
package com.unifiededucation.backend.repository;

import java.util.List;
import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Assignment;

@Repository
public interface AssignmentRepository
        extends JpaRepository<Assignment, Long> {

    List<Assignment> findByCourseCode(String courseCode);

    List<Assignment> findByCourseCodeIn(
            Collection<String> courseCodes);

    List<Assignment> findByCourseCodeInOrderByDueDateAsc(
            Collection<String> courseCodes);

    long countByCourseCode(String courseCode);

    long countByCourseCodeAndStatusIgnoreCase(
            String courseCode, String status);
}
