
package com.unifiededucation.backend.service;

import java.util.List;
import java.util.Objects;
import java.util.function.Function;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.dto.ParentDashboardResponse;
import com.unifiededucation.backend.dto.ParentDashboardResponse.*;
import com.unifiededucation.backend.model.*;
import com.unifiededucation.backend.repository.*;

@Service
public class ParentDashboardService {

    private final UserRepository userRepository;
    private final ParentRepository parentRepository;
    private final StudentRepository studentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;
    private final FeeRepository feeRepository;
    private final EnrollmentRepository enrollmentRepository;

    public ParentDashboardService(
            UserRepository userRepository,
            ParentRepository parentRepository,
            StudentRepository studentRepository,
            AttendanceRepository attendanceRepository,
            MarksRepository marksRepository,
            FeeRepository feeRepository,
            EnrollmentRepository enrollmentRepository) {

        this.userRepository = userRepository;
        this.parentRepository = parentRepository;
        this.studentRepository = studentRepository;
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
        this.feeRepository = feeRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('PARENT')")
    public ParentDashboardResponse getDashboard() {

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

        if (!"PARENT".equals(user.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Parent access required");
        }

        Parent parent = parentRepository
                .findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Parent profile not linked"));

        if (parent.getStudentRefId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Student profile not linked");
        }

        Student student = studentRepository
                .findById(parent.getStudentRefId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Linked student not found"));

        String studentId = student.getStudentId();

        if (studentId == null || studentId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid linked student ID");
        }

        ParentInfo parentInfo = new ParentInfo(
                parent.getParentId(),
                parent.getFullName(),
                parent.getRelationship());

        StudentInfo studentInfo = new StudentInfo(
                student.getStudentId(),
                student.getFullName(),
                student.getDepartment(),
                student.getYear(),
                student.getSemester());

        return new ParentDashboardResponse(
                parentInfo,
                studentInfo,
                getAttendance(studentId),
                getAcademics(studentId),
                getFees(studentId),
                getCourses(studentId));
    }

    private AttendanceSummary getAttendance(String studentId) {

        List<Attendance> attendance = attendanceRepository
                .findByStudentIdOrderByAttendanceDateDesc(
                        studentId);

        long total = attendance.size();

        long present = attendance.stream()
                .filter(a -> "Present".equalsIgnoreCase(
                        a.getStatus()))
                .count();

        long absent = attendance.stream()
                .filter(a -> "Absent".equalsIgnoreCase(
                        a.getStatus()))
                .count();

        long other = total - present - absent;

        long recordedClasses = present + absent;

        Double percentage = recordedClasses == 0
                ? null
                : round((present * 100.0) / recordedClasses);

        List<AttendanceInfo> records = attendance.stream()
                .map(a -> new AttendanceInfo(
                        a.getCourseCode(),
                        a.getCourseName(),
                        a.getAttendanceDate(),
                        a.getStatus()))
                .toList();

        return new AttendanceSummary(
                total,
                present,
                absent,
                other,
                percentage,
                records);
    }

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

    private FeeSummary getFees(String studentId) {

        List<Fee> fees = feeRepository
                .findByStudentIdOrderBySemesterDesc(
                        studentId);

        Double total = sumAmounts(fees, Fee::getTotalFee);
        Double paid = sumAmounts(fees, Fee::getPaidAmount);
        Double balance = sumAmounts(fees, Fee::getBalanceAmount);

        Double percentage = null;

        if (total != null && paid != null
                && balance != null
                && total > 0
                && paid <= total
                && Math.abs(total - paid - balance) < 0.01) {

            percentage = round((paid * 100.0) / total);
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
