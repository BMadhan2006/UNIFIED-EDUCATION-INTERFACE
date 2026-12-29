
package com.unifiededucation.backend.dto;

import java.util.List;

public record StaffDashboardResponse(

    StaffInfo staff,
    DashboardSummary summary,
    List<CourseInfo> courses,
    List<StudentInfo> students,
    AttendanceSummary attendance,
    AcademicSummary academics,
    List<AssignmentInfo> assignments

) {

    // Staff profile

    public record StaffInfo(
        String teacherId,
        String fullName,
        String email,
        String phone,
        String department,
        String qualification,
        String specialization
    ) {}

    // Dashboard KPI cards

    public record DashboardSummary(
        long totalCourses,
        long totalStudents,
        long totalEnrollments,
        long totalCredits,
        Double averageAttendance,
        Double averageMarks,
        long totalAssignments,
        long pendingAssignments
    ) {}

    // Assigned courses

    public record CourseInfo(
        String courseCode,
        String courseName,
        String description,
        String department,
        Integer semester,
        Integer credits,
        long totalStudents,
        Double attendancePercentage,
        Double averageMarks
    ) {}

    // Assigned students

    public record StudentInfo(
        String studentId,
        String fullName,
        String department,
        Integer year,
        Integer semester,
        List<String> courseCodes,
        Double attendancePercentage,
        Double averageMarks
    ) {}

    // Attendance analytics

    public record AttendanceSummary(
        long totalRecords,
        long presentRecords,
        long absentRecords,
        long otherRecords,
        Double attendancePercentage,
        List<CourseAttendance> courseWise,
        List<AttendanceInfo> records
    ) {}

    public record CourseAttendance(
        String courseCode,
        String courseName,
        long totalRecords,
        long presentRecords,
        long absentRecords,
        long otherRecords,
        Double attendancePercentage
    ) {}

    public record AttendanceInfo(
        String studentId,
        String studentName,
        String courseCode,
        String courseName,
        String attendanceDate,
        String status
    ) {}

    // Academic performance analytics

    public record AcademicSummary(
        long totalRecords,
        long validRecords,
        Double averageMarks,
        Integer highestMarks,
        Integer lowestMarks,
        long passedRecords,
        long failedRecords,
        Double passPercentage,
        List<CoursePerformance> courseWise,
        List<GradeDistribution> gradeDistribution,
        List<MarksInfo> records
    ) {}

    public record CoursePerformance(
        String courseCode,
        String courseName,
        long totalRecords,
        long validRecords,
        Double averageMarks,
        Integer highestMarks,
        Integer lowestMarks,
        long passedRecords,
        long failedRecords,
        Double passPercentage
    ) {}

    public record GradeDistribution(
        String grade,
        long total
    ) {}

    public record MarksInfo(
        String studentId,
        String studentName,
        String courseCode,
        String courseName,
        Integer internalMarks,
        Integer externalMarks,
        Integer totalMarks,
        String grade
    ) {}

    // Assignment management

    public record AssignmentInfo(
        String assignmentId,
        String assignmentTitle,
        String courseCode,
        String courseName,
        String dueDate,
        String totalMarks,
        String status
    ) {}
}
