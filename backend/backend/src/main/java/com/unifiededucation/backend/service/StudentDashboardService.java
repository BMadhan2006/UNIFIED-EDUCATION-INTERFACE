
package com.unifiededucation.backend.service;

import java.util.List;
import java.util.Objects;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.dto.StudentDashboardResponse;
import com.unifiededucation.backend.dto.StudentDashboardResponse.*;
import com.unifiededucation.backend.model.*;
import com.unifiededucation.backend.repository.*;

@Service
public class StudentDashboardService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;
    private final FeeRepository feeRepository;
    private final EnrollmentRepository enrollmentRepository;

    public StudentDashboardService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            AttendanceRepository attendanceRepository,
            MarksRepository marksRepository,
            FeeRepository feeRepository,
            EnrollmentRepository enrollmentRepository) {

        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
        this.feeRepository = feeRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('STUDENT')")
    public StudentDashboardResponse getDashboard() {

        var authentication = SecurityContextHolder
                .getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required");
        }

        User user = userRepository
                .findByUsername(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Account not found"));

        if (!"STUDENT".equals(user.getRole())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Student access required");
        }

        Student student = studentRepository
                .findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Student profile not linked"));

        String studentId = student.getStudentId();

        if (studentId == null || studentId.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid linked student ID");
        }

        StudentInfo studentInfo = new StudentInfo(
                student.getStudentId(),
                student.getFullName(),
                student.getEmail(),
                student.getPhone(),
                student.getDepartment(),
                student.getYear(),
                student.getSemester(),
                student.getAddress());

        return new StudentDashboardResponse(
                studentInfo,
                getAttendance(studentId),
                getAcademics(studentId),
                getFees(studentId),
                getCourses(studentId));
    }

    // ==========================================
    // ATTENDANCE ANALYTICS
    // ==========================================

    private AttendanceSummary getAttendance(String studentId) {

        List<Attendance> attendance = attendanceRepository
                .findByStudentIdOrderByAttendanceDateDesc(
                        studentId);

        long total = attendance.size();

        long present = countStatus(attendance, "Present");

        long absent = countStatus(attendance, "Absent");

        long other = total - present - absent;

        Double percentage = attendancePercentage(
                present, absent);

        List<AttendanceInfo> records = attendance.stream()
                .map(a -> new AttendanceInfo(
                        a.getCourseCode(),
                        a.getCourseName(),
                        a.getAttendanceDate(),
                        a.getStatus()))
                .toList();

        Map<String, List<Attendance>> groupedAttendance =
                attendance.stream()
                        .filter(a -> a.getCourseCode() != null)
                        .filter(a -> !a.getCourseCode().isBlank())
                        .collect(Collectors.groupingBy(
                                Attendance::getCourseCode,
                                LinkedHashMap::new,
                                Collectors.toList()));

        List<SubjectAttendance> subjects =
                groupedAttendance.entrySet()
                        .stream()
                        .sorted(Map.Entry.comparingByKey())
                        .map(entry -> {

                            List<Attendance> subjectRecords =
                                    entry.getValue();

                            long subjectTotal =
                                    subjectRecords.size();

                            long subjectPresent =
                                    countStatus(
                                            subjectRecords,
                                            "Present");

                            long subjectAbsent =
                                    countStatus(
                                            subjectRecords,
                                            "Absent");

                            long subjectOther =
                                    subjectTotal
                                    - subjectPresent
                                    - subjectAbsent;

                            String courseName = subjectRecords
                                    .stream()
                                    .map(Attendance::getCourseName)
                                    .filter(Objects::nonNull)
                                    .filter(name -> !name.isBlank())
                                    .findFirst()
                                    .orElse(entry.getKey());

                            return new SubjectAttendance(
                                    entry.getKey(),
                                    courseName,
                                    subjectTotal,
                                    subjectPresent,
                                    subjectAbsent,
                                    subjectOther,
                                    attendancePercentage(
                                            subjectPresent,
                                            subjectAbsent));
                        })
                        .toList();

        return new AttendanceSummary(
                total,
                present,
                absent,
                other,
                percentage,
                records,
                subjects);
    }

    private long countStatus(
            List<Attendance> records,
            String status) {

        return records.stream()
                .filter(a -> status.equalsIgnoreCase(
                        a.getStatus()))
                .count();
    }

    private Double attendancePercentage(
            long present,
            long absent) {

        long recordedClasses = present + absent;

        if (recordedClasses == 0) {
            return null;
        }

        return round(
                (present * 100.0) / recordedClasses);
    }

    // ==========================================
    // ACADEMIC PERFORMANCE
    // ==========================================

    private AcademicSummary getAcademics(String studentId) {

        List<Marks> marks = marksRepository
                .findByStudentIdOrderByCourseCodeAsc(
                        studentId);

        List<Integer> totals = marks.stream()
                .map(Marks::getTotalMarks)
                .filter(Objects::nonNull)
                .filter(value -> value >= 0 && value <= 100)
                .toList();

        Double average = totals.isEmpty()
                ? null
                : round(totals.stream()
                        .mapToInt(Integer::intValue)
                        .average()
                        .orElseThrow());

        Integer highest = totals.stream()
                .max(Integer::compareTo)
                .orElse(null);

        Integer lowest = totals.stream()
                .min(Integer::compareTo)
                .orElse(null);

        long totalSubjects = marks.stream()
                .map(Marks::getCourseCode)
                .filter(Objects::nonNull)
                .filter(code -> !code.isBlank())
                .distinct()
                .count();

        List<MarksInfo> records = marks.stream()
                .map(m -> new MarksInfo(
                        m.getCourseCode(),
                        m.getCourseName(),
                        m.getInternalMarks(),
                        m.getExternalMarks(),
                        m.getTotalMarks(),
                        m.getGrade()))
                .toList();

        return new AcademicSummary(
                totalSubjects,
                average,
                highest,
                lowest,
                records);
    }

    // ==========================================
    // FEE ANALYTICS
    // ==========================================

    private FeeSummary getFees(String studentId) {

        List<Fee> fees = feeRepository
                .findByStudentIdOrderBySemesterDesc(
                        studentId);

        Double total = sumAmounts(
                fees, Fee::getTotalFee);

        Double paid = sumAmounts(
                fees, Fee::getPaidAmount);

        Double balance = sumAmounts(
                fees, Fee::getBalanceAmount);

        Double percentage = null;

        if (total != null
                && paid != null
                && balance != null
                && total > 0
                && paid <= total
                && Math.abs(total - paid - balance) < 0.01) {

            percentage = round(
                    (paid * 100.0) / total);
        }

        List<FeeInfo> records = fees.stream()
                .map(f -> new FeeInfo(
                        f.getFeeId(),
                        f.getSemester(),
                        f.getTotalFee(),
                        f.getPaidAmount(),
                        f.getBalanceAmount(),
                        f.getPaymentStatus()))
                .toList();

        return new FeeSummary(
                total,
                paid,
                balance,
                percentage,
                records);
    }

    // ==========================================
    // ENROLLED COURSES
    // ==========================================

    private List<CourseInfo> getCourses(String studentId) {

        return enrollmentRepository
                .findByStudentId(studentId)
                .stream()
                .map(e -> new CourseInfo(
                        e.getCourseCode(),
                        e.getCourseName(),
                        e.getEnrollmentDate(),
                        e.getStatus()))
                .toList();
    }

    // ==========================================
    // UTILITY METHODS
    // ==========================================

    private Double sumAmounts(
            List<Fee> fees,
            Function<Fee, Double> getter) {

        if (fees.isEmpty()) {
            return null;
        }

        double total = 0;

        for (Fee fee : fees) {

            Double amount = getter.apply(fee);

            if (amount == null
                    || !Double.isFinite(amount)
                    || amount < 0) {

                return null;
            }

            total += amount;
        }

        return Double.isFinite(total)
                ? round(total)
                : null;
    }

    private double round(double value) {

        return Math.round(value * 100.0) / 100.0;
    }
}
