
package com.unifiededucation.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Course;

@Repository
public interface CourseRepository
        extends JpaRepository<Course, Long> {

    List<Course> findByTeacherRefId(Long teacherRefId);

    List<Course> findByTeacherRefIdOrderBySemesterAscCourseCodeAsc(
            Long teacherRefId);

    long countByTeacherRefId(Long teacherRefId);

    Optional<Course> findByIdAndTeacherRefId(
            Long id, Long teacherRefId);

    boolean existsByIdAndTeacherRefId(
            Long id, Long teacherRefId);
}
