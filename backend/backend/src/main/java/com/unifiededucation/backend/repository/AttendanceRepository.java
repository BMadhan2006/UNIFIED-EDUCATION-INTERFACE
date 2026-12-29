
package com.unifiededucation.backend.repository;

import java.util.List;
import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Attendance;

@Repository
public interface AttendanceRepository
        extends JpaRepository<Attendance, Long> {

    // Student and Parent Dashboard

    List<Attendance> findByStudentId(String studentId);

    List<Attendance> findByStudentIdOrderByAttendanceDateDesc(
            String studentId);

    long countByStudentId(String studentId);

    long countByStudentIdAndStatusIgnoreCase(
            String studentId, String status);

    // Staff Dashboard

    List<Attendance> findByCourseCode(String courseCode);

    List<Attendance> findByCourseCodeIn(
            Collection<String> courseCodes);

    List<Attendance> findByCourseCodeInOrderByAttendanceDateDesc(
            Collection<String> courseCodes);

    List<Attendance> findByCourseCodeAndStudentId(
            String courseCode, String studentId);

    long countByCourseCode(String courseCode);

    long countByCourseCodeAndStatusIgnoreCase(
            String courseCode, String status);
}
