
package com.unifiededucation.backend.service;

import java.util.*;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.model.*;
import com.unifiededucation.backend.repository.*;
import com.unifiededucation.backend.dto.StaffDashboardResponse;
import com.unifiededucation.backend.dto.StaffDashboardResponse.*;

@Service
public class StaffDashboardService {

    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;
    private final CourseRepository courseRepository;
    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;
    private final AssignmentRepository assignmentRepository;

    public StaffDashboardService(
            UserRepository userRepository,
            TeacherRepository teacherRepository,
            CourseRepository courseRepository,
            StudentRepository studentRepository,
            EnrollmentRepository enrollmentRepository,
            AttendanceRepository attendanceRepository,
            MarksRepository marksRepository,
            AssignmentRepository assignmentRepository) {

        this.userRepository = userRepository;
        this.teacherRepository = teacherRepository;
        this.courseRepository = courseRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasAnyRole('STAFF', 'TEACHER')")
    public StaffDashboardResponse getDashboard() {

        // Identify authenticated staff

        var authentication = SecurityContextHolder
            .getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authentication required"
            );
        }

        var user = userRepository
            .findByUsername(authentication.getName())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Account not found"
                )
            );

        if (!"STAFF".equals(user.getRole())
                && !"TEACHER".equals(user.getRole())) {

            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Staff access required"
            );
        }

        Teacher teacher = teacherRepository
            .findByUserId(user.getId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No linked teacher profile"
                )
            );

        // Staff profile

        StaffInfo staff = new StaffInfo(
            teacher.getTeacherId(),
            teacher.getFullName(),
            teacher.getEmail(),
            teacher.getPhone(),
            teacher.getDepartment(),
            teacher.getQualification(),
            teacher.getSpecialization()
        );

        // Retrieve only assigned courses

        List<Course> courses = courseRepository
            .findByTeacherRefIdOrderBySemesterAscCourseCodeAsc(
                teacher.getId()
            );

        Set<String> courseCodes = courses.stream()
            .map(Course::getCourseCode)
            .filter(this::hasText)
            .collect(Collectors.toSet());

        Map<String, Course> courseMap = new HashMap<>();

        for (Course course : courses) {

            if (hasText(course.getCourseCode())) {
                courseMap.put(
                    course.getCourseCode(),
                    course
                );
            }
        }

        // Retrieve active enrollments

        List<Enrollment> enrollments =
            courseCodes.isEmpty()
                ? List.of()
                : enrollmentRepository
                    .findByCourseCodeInAndStatusIgnoreCase(
                        courseCodes, "ACTIVE"
                    );

        Map<String, Student> studentMap =
            new LinkedHashMap<>();

        Map<String, Set<String>> courseStudents =
            new HashMap<>();

        Map<String, Set<String>> studentCourses =
            new LinkedHashMap<>();

        for (Enrollment enrollment : enrollments) {

            String studentId = enrollment.getStudentId();
            String courseCode = enrollment.getCourseCode();

            if (!hasText(studentId)
                    || !courseCodes.contains(courseCode)) {
                continue;
            }

            if (!studentMap.containsKey(studentId)) {

                studentRepository
                    .findByStudentId(studentId)
                    .filter(student ->
                        studentId.equals(
                            student.getStudentId()
                        )
                    )
                    .ifPresent(student ->
                        studentMap.put(studentId, student)
                    );
            }

            if (!studentMap.containsKey(studentId)) {
                continue;
            }

            courseStudents
                .computeIfAbsent(
                    courseCode,
                    key -> new LinkedHashSet<>()
                )
                .add(studentId);

            studentCourses
                .computeIfAbsent(
                    studentId,
                    key -> new LinkedHashSet<>()
                )
                .add(courseCode);
        }

        // Retrieve authorized attendance records

        List<Attendance> attendanceRecords =
            courseCodes.isEmpty()
                ? List.of()
                : attendanceRepository
                    .findByCourseCodeInOrderByAttendanceDateDesc(
                        courseCodes
                    )
                    .stream()
                    .filter(record ->
                        isAuthorizedPair(
                            courseStudents,
                            record.getCourseCode(),
                            record.getStudentId()
                        )
                    )
                    .toList();

        // Retrieve authorized marks records

        List<Marks> marksRecords =
            courseCodes.isEmpty()
                ? List.of()
                : marksRepository
                    .findByCourseCodeInOrderByCourseCodeAsc(
                        courseCodes
                    )
                    .stream()
                    .filter(record ->
                        isAuthorizedPair(
                            courseStudents,
                            record.getCourseCode(),
                            record.getStudentId()
                        )
                    )
                    .toList();

        // Retrieve assignments for assigned courses

        List<Assignment> assignments =
            courseCodes.isEmpty()
                ? List.of()
                : assignmentRepository
                    .findByCourseCodeInOrderByDueDateAsc(
                        courseCodes
                    )
                    .stream()
                    .filter(assignment ->
                        courseCodes.contains(
                            assignment.getCourseCode()
                        )
                    )
                    .toList();

        // Group attendance and marks

        Map<String, List<Attendance>> attendanceByCourse =
            attendanceRecords.stream()
                .collect(Collectors.groupingBy(
                    Attendance::getCourseCode
                ));

        Map<String, List<Attendance>> attendanceByStudent =
            attendanceRecords.stream()
                .collect(Collectors.groupingBy(
                    Attendance::getStudentId
                ));

        Map<String, List<Marks>> marksByCourse =
            marksRecords.stream()
                .collect(Collectors.groupingBy(
                    Marks::getCourseCode
                ));

        Map<String, List<Marks>> marksByStudent =
            marksRecords.stream()
                .collect(Collectors.groupingBy(
                    Marks::getStudentId
                ));

        // Course analytics

        List<CourseInfo> courseInfo = new ArrayList<>();

        List<CourseAttendance> courseAttendance =
            new ArrayList<>();

        List<CoursePerformance> coursePerformance =
            new ArrayList<>();

        for (Course course : courses) {

            String code = course.getCourseCode();

            List<Attendance> courseAtt =
                attendanceByCourse.getOrDefault(
                    code, List.of()
                );

            List<Marks> courseMarks =
                marksByCourse.getOrDefault(
                    code, List.of()
                );

            long present = countAttendance(
                courseAtt, "Present"
            );

            long absent = countAttendance(
                courseAtt, "Absent"
            );

            long other = courseAtt.size()
                - present - absent;

            long totalStudents = courseStudents
                .getOrDefault(code, Set.of())
                .size();

            Double attendancePercentage =
                percentage(present, present + absent);

            courseInfo.add(new CourseInfo(
                code,
                course.getCourseName(),
                course.getDescription(),
                course.getDepartment(),
                course.getSemester(),
                course.getCredits(),
                totalStudents,
                attendancePercentage,
                averageMarks(courseMarks)
            ));

            courseAttendance.add(new CourseAttendance(
                code,
                course.getCourseName(),
                courseAtt.size(),
                present,
                absent,
                other,
                attendancePercentage
            ));

            long passed = countPassed(courseMarks);
            long failed = countFailed(courseMarks);

            coursePerformance.add(new CoursePerformance(
                code,
                course.getCourseName(),
                courseMarks.size(),
                validMarks(courseMarks).size(),
                averageMarks(courseMarks),
                highestMarks(courseMarks),
                lowestMarks(courseMarks),
                passed,
                failed,
                percentage(passed, passed + failed)
            ));
        }

        // Assigned student information

        List<StudentInfo> studentInfo =
            new ArrayList<>();

        for (Student student : studentMap.values()) {

            String studentId = student.getStudentId();

            List<Attendance> studentAtt =
                attendanceByStudent.getOrDefault(
                    studentId, List.of()
                );

            List<Marks> studentMarks =
                marksByStudent.getOrDefault(
                    studentId, List.of()
                );

            long present = countAttendance(
                studentAtt, "Present"
            );

            long absent = countAttendance(
                studentAtt, "Absent"
            );

            List<String> assignedCodes =
                studentCourses
                    .getOrDefault(studentId, Set.of())
                    .stream()
                    .sorted()
                    .toList();

            studentInfo.add(new StudentInfo(
                studentId,
                student.getFullName(),
                student.getDepartment(),
                student.getYear(),
                student.getSemester(),
                assignedCodes,
                percentage(present, present + absent),
                averageMarks(studentMarks)
            ));
        }

        studentInfo.sort(
            Comparator.comparing(StudentInfo::studentId)
        );

        // Attendance summary

        long presentRecords = countAttendance(
            attendanceRecords, "Present"
        );

        long absentRecords = countAttendance(
            attendanceRecords, "Absent"
        );

        long otherRecords = attendanceRecords.size()
            - presentRecords - absentRecords;

        Double overallAttendance = percentage(
            presentRecords,
            presentRecords + absentRecords
        );

        List<AttendanceInfo> attendanceInfo =
            attendanceRecords.stream()
                .map(record -> new AttendanceInfo(
                    record.getStudentId(),
                    studentMap.get(
                        record.getStudentId()
                    ).getFullName(),
                    record.getCourseCode(),
                    courseMap.get(
                        record.getCourseCode()
                    ).getCourseName(),
                    record.getAttendanceDate(),
                    record.getStatus()
                ))
                .toList();

        AttendanceSummary attendanceSummary =
            new AttendanceSummary(
                attendanceRecords.size(),
                presentRecords,
                absentRecords,
                otherRecords,
                overallAttendance,
                courseAttendance,
                attendanceInfo
            );

        // Academic summary

        long passedRecords = countPassed(marksRecords);
        long failedRecords = countFailed(marksRecords);

        Map<String, Long> gradeCounts =
            new LinkedHashMap<>();

        for (String grade : List.of(
                "A+", "A", "B+", "B",
                "C", "D", "F", "Unknown")) {

            gradeCounts.put(grade, 0L);
        }

        for (Marks record : validMarks(marksRecords)) {

            String grade = hasText(record.getGrade())
                ? record.getGrade()
                    .trim()
                    .toUpperCase(Locale.ROOT)
                : "Unknown";

            if (!gradeCounts.containsKey(grade)) {
                grade = "Unknown";
            }

            gradeCounts.merge(grade, 1L, Long::sum);
        }

        List<GradeDistribution> gradeDistribution =
            gradeCounts.entrySet()
                .stream()
                .map(entry -> new GradeDistribution(
                    entry.getKey(),
                    entry.getValue()
                ))
                .toList();

        List<MarksInfo> marksInfo =
            marksRecords.stream()
                .map(record -> new MarksInfo(
                    record.getStudentId(),
                    studentMap.get(
                        record.getStudentId()
                    ).getFullName(),
                    record.getCourseCode(),
                    courseMap.get(
                        record.getCourseCode()
                    ).getCourseName(),
                    record.getInternalMarks(),
                    record.getExternalMarks(),
                    record.getTotalMarks(),
                    record.getGrade()
                ))
                .toList();

        AcademicSummary academicSummary =
            new AcademicSummary(
                marksRecords.size(),
                validMarks(marksRecords).size(),
                averageMarks(marksRecords),
                highestMarks(marksRecords),
                lowestMarks(marksRecords),
                passedRecords,
                failedRecords,
                percentage(
                    passedRecords,
                    passedRecords + failedRecords
                ),
                coursePerformance,
                gradeDistribution,
                marksInfo
            );

        // Assignment information

        List<AssignmentInfo> assignmentInfo =
            assignments.stream()
                .map(assignment -> new AssignmentInfo(
                    assignment.getAssignmentId(),
                    assignment.getAssignmentTitle(),
                    assignment.getCourseCode(),
                    courseMap.get(
                        assignment.getCourseCode()
                    ).getCourseName(),
                    assignment.getDueDate(),
                    assignment.getTotalMarks(),
                    assignment.getStatus()
                ))
                .toList();

        long pendingAssignments =
            assignments.stream()
                .filter(assignment ->
                    "Pending".equalsIgnoreCase(
                        assignment.getStatus()
                    )
                )
                .count();

        // Dashboard KPI summary

        long totalCredits = courses.stream()
            .map(Course::getCredits)
            .filter(Objects::nonNull)
            .mapToLong(Integer::longValue)
            .sum();

        long totalEnrollments = courseStudents
            .values()
            .stream()
            .mapToLong(Set::size)
            .sum();

        DashboardSummary summary =
            new DashboardSummary(
                courses.size(),
                studentInfo.size(),
                totalEnrollments,
                totalCredits,
                overallAttendance,
                averageMarks(marksRecords),
                assignments.size(),
                pendingAssignments
            );

        return new StaffDashboardResponse(
            staff,
            summary,
            courseInfo,
            studentInfo,
            attendanceSummary,
            academicSummary,
            assignmentInfo
        );
    }

    // Authorization helper

    private boolean isAuthorizedPair(
            Map<String, Set<String>> courseStudents,
            String courseCode,
            String studentId) {

        if (!hasText(courseCode)
                || !hasText(studentId)) {
            return false;
        }

        return courseStudents
            .getOrDefault(courseCode, Set.of())
            .contains(studentId);
    }

    // Attendance calculation

    private long countAttendance(
            List<Attendance> records,
            String status) {

        return records.stream()
            .filter(record ->
                status.equalsIgnoreCase(
                    record.getStatus()
                )
            )
            .count();
    }

    // Validate marks for analytics

    private List<Marks> validMarks(
            List<Marks> records) {

        return records.stream()
            .filter(record ->
                record.getTotalMarks() != null
                && record.getTotalMarks() >= 0
                && record.getTotalMarks() <= 100
            )
            .toList();
    }

    // Average marks

    private Double averageMarks(
            List<Marks> records) {

        OptionalDouble average = validMarks(records)
            .stream()
            .mapToInt(Marks::getTotalMarks)
            .average();

        return average.isPresent()
            ? round(average.getAsDouble())
            : null;
    }

    // Highest marks

    private Integer highestMarks(
            List<Marks> records) {

        return validMarks(records)
            .stream()
            .map(Marks::getTotalMarks)
            .max(Integer::compareTo)
            .orElse(null);
    }

    // Lowest marks

    private Integer lowestMarks(
            List<Marks> records) {

        return validMarks(records)
            .stream()
            .map(Marks::getTotalMarks)
            .min(Integer::compareTo)
            .orElse(null);
    }

    // Demo pass threshold: 40 out of 100

    private long countPassed(List<Marks> records) {

        return validMarks(records)
            .stream()
            .filter(record ->
                record.getTotalMarks() >= 40
            )
            .count();
    }

    private long countFailed(List<Marks> records) {

        return validMarks(records)
            .stream()
            .filter(record ->
                record.getTotalMarks() < 40
            )
            .count();
    }

    // Percentage calculation

    private Double percentage(
            long numerator,
            long denominator) {

        if (denominator <= 0) {
            return null;
        }

        return round(
            numerator * 100.0 / denominator
        );
    }

    private double round(double value) {

        return Math.round(value * 100.0) / 100.0;
    }

    private boolean hasText(String value) {

        return value != null && !value.isBlank();
    }
}
