
package com.unifiededucation.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.unifiededucation.backend.dto.DashboardResponse;
import com.unifiededucation.backend.repository.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private TeacherRepository teacherRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private MarksRepository marksRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private ExaminationRepository examinationRepository;

    @Autowired
    private AssignmentRepository assignmentRepository;

    @Autowired
    private FeeRepository feeRepository;

    @Autowired
    private LibraryRepository libraryRepository;

    @Autowired
    private AdmissionRepository admissionRepository;

    @GetMapping("/stats")
    public DashboardResponse dashboard() {

        DashboardResponse response = new DashboardResponse();

        response.setStudents(studentRepository.count());
        response.setTeachers(teacherRepository.count());
        response.setCourses(courseRepository.count());
        response.setEnrollments(enrollmentRepository.count());
        response.setAttendance(attendanceRepository.count());
        response.setMarks(marksRepository.count());
        response.setNotifications(notificationRepository.count());
        response.setExaminations(examinationRepository.count());
        response.setAssignments(assignmentRepository.count());
        response.setFees(feeRepository.count());
        response.setLibrary(libraryRepository.count());
        response.setAdmissions(admissionRepository.count());

        return response;
    }
}
