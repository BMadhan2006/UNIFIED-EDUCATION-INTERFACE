
package com.unifiededucation.backend.dto;

import java.util.List;

public record ParentDashboardResponse(

        ParentInfo parent,
        StudentInfo student,
        AttendanceSummary attendance,
        AcademicSummary academics,
        FeeSummary fees,
        List<CourseInfo> courses

) {

    public record ParentInfo(
            String parentId,
            String fullName,
            String relationship
    ) {}

    public record StudentInfo(
            String studentId,
            String fullName,
            String department,
            Integer year,
            Integer semester
    ) {}

    public record AttendanceSummary(
            long totalClasses,
            long presentClasses,
            long absentClasses,
            long otherClasses,
            Double attendancePercentage,
            List<AttendanceInfo> records
    ) {}

    public record AttendanceInfo(
            String courseCode,
            String courseName,
            String attendanceDate,
            String status
    ) {}

    public record AcademicSummary(
            long totalSubjects,
            Double averageMarks,
            Integer highestMarks,
            Integer lowestMarks,
            List<MarksInfo> records
    ) {}

    public record MarksInfo(
            String courseCode,
            String courseName,
            Integer internalMarks,
            Integer externalMarks,
            Integer totalMarks,
            String grade
    ) {}

    public record FeeSummary(
            Double totalFee,
            Double paidAmount,
            Double balanceAmount,
            Double paymentPercentage,
            List<FeeInfo> records
    ) {}

    public record FeeInfo(
            String feeId,
            Integer semester,
            Double totalFee,
            Double paidAmount,
            Double balanceAmount,
            String paymentStatus
    ) {}

    public record CourseInfo(
            String courseCode,
            String courseName,
            String enrollmentDate,
            String status
    ) {}
}
