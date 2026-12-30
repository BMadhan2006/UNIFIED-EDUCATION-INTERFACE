package com.unifiededucation.backend.service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminDashboardService {

    private final JdbcTemplate jdbc;

    public AdminDashboardService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboard() {

        Map<String, Object> dashboard =
                new LinkedHashMap<>();

        dashboard.put("generatedAt", Instant.now().toString());

        dashboard.put("overview", getOverview());
        dashboard.put("departments", getDepartments());
        dashboard.put("attendance", getAttendance());
        dashboard.put("academics", getAcademics());
        dashboard.put("finance", getFinance());
        dashboard.put("library", getLibrary());
        dashboard.put("registration", getRegistration());

        dashboard.put(
                "enrollmentStatus",
                statusCounts("enrollments", "status")
        );

        dashboard.put(
                "admissionStatus",
                statusCounts("admissions", "status")
        );

        dashboard.put(
                "placementStatus",
                statusCounts("placements", "status")
        );

        dashboard.put(
                "assignmentStatus",
                statusCounts("assignments", "status")
        );

        dashboard.put(
                "paymentStatus",
                statusCounts("fees", "payment_status")
        );

        dashboard.put(
                "accountRoles",
                statusCounts("users", "role")
        );

        dashboard.put(
                "activationStatus",
                getActivationStatus()
        );

        return dashboard;
    }

    // INSTITUTION OVERVIEW

    private Map<String, Object> getOverview() {

        return jdbc.queryForMap("""
            SELECT
                (SELECT COUNT(*) FROM students)
                    AS students,
                (SELECT COUNT(*) FROM teachers)
                    AS teachers,
                (SELECT COUNT(*) FROM parents)
                    AS parents,
                (SELECT COUNT(*) FROM courses)
                    AS courses,
                (SELECT COUNT(*) FROM courses
                    WHERE teacher_ref_id IS NOT NULL)
                    AS assignedCourses,
                (SELECT COUNT(*) FROM courses
                    WHERE teacher_ref_id IS NULL)
                    AS unassignedCourses,
                (SELECT COUNT(*) FROM enrollments)
                    AS enrollments,
                (SELECT COUNT(*) FROM enrollments
                    WHERE UPPER(TRIM(status)) = 'ACTIVE')
                    AS activeEnrollments,
                (SELECT COUNT(*) FROM attendance)
                    AS attendance,
                (SELECT COUNT(*) FROM marks)
                    AS marks,
                (SELECT COUNT(*) FROM assignments)
                    AS assignments,
                (SELECT COUNT(*) FROM examinations)
                    AS examinations,
                (SELECT COUNT(*) FROM fees)
                    AS fees,
                (SELECT COUNT(*) FROM `library`)
                    AS `library`,
                (SELECT COUNT(*) FROM admissions)
                    AS admissions,
                (SELECT COUNT(*) FROM placements)
                    AS placements,
                (SELECT COUNT(*) FROM timetable)
                    AS timetable,
                (SELECT COUNT(*) FROM notifications)
                    AS notifications,
                (SELECT COUNT(*) FROM users)
                    AS users
            """);
    }

    // DEPARTMENT DISTRIBUTION

    private List<Map<String, Object>> getDepartments() {

        return jdbc.queryForList("""
            SELECT
                COALESCE(
                    NULLIF(TRIM(department), ''),
                    'Unspecified'
                ) AS department,
                SUM(studentCount) AS students,
                SUM(teacherCount) AS teachers,
                SUM(courseCount) AS courses
            FROM (
                SELECT
                    department,
                    1 AS studentCount,
                    0 AS teacherCount,
                    0 AS courseCount
                FROM students

                UNION ALL

                SELECT department, 0, 1, 0
                FROM teachers

                UNION ALL

                SELECT department, 0, 0, 1
                FROM courses
            ) department_data
            GROUP BY
                COALESCE(
                    NULLIF(TRIM(department), ''),
                    'Unspecified'
                )
            ORDER BY students DESC, department
            """);
    }

    // ATTENDANCE ANALYTICS

    private Map<String, Object> getAttendance() {

        return jdbc.queryForMap("""
            SELECT
                COUNT(*) AS totalRecords,

                COUNT(CASE
                    WHEN UPPER(TRIM(status)) = 'PRESENT'
                    THEN 1 END) AS presentRecords,

                COUNT(CASE
                    WHEN UPPER(TRIM(status)) = 'ABSENT'
                    THEN 1 END) AS absentRecords,

                COUNT(CASE
                    WHEN status IS NULL
                    OR UPPER(TRIM(status))
                        NOT IN ('PRESENT', 'ABSENT')
                    THEN 1 END) AS otherRecords,

                ROUND(
                    100.0 * COUNT(CASE
                        WHEN UPPER(TRIM(status)) = 'PRESENT'
                        THEN 1 END)
                    /
                    NULLIF(
                        COUNT(CASE
                            WHEN UPPER(TRIM(status))
                                IN ('PRESENT', 'ABSENT')
                            THEN 1 END),
                        0
                    ),
                    2
                ) AS attendancePercentage

            FROM attendance
            """);
    }

    // ACADEMIC PERFORMANCE

    private Map<String, Object> getAcademics() {

        return jdbc.queryForMap("""
            SELECT
                COUNT(*) AS totalRecords,

                COUNT(CASE
                    WHEN total_marks BETWEEN 0 AND 100
                    THEN 1 END) AS validRecords,

                COUNT(CASE
                    WHEN total_marks IS NULL
                    OR total_marks NOT BETWEEN 0 AND 100
                    THEN 1 END) AS invalidRecords,

                ROUND(AVG(CASE
                    WHEN total_marks BETWEEN 0 AND 100
                    THEN total_marks END), 2)
                    AS averageMarks,

                MAX(CASE
                    WHEN total_marks BETWEEN 0 AND 100
                    THEN total_marks END)
                    AS highestMarks,

                MIN(CASE
                    WHEN total_marks BETWEEN 0 AND 100
                    THEN total_marks END)
                    AS lowestMarks,

                COUNT(CASE
                    WHEN total_marks BETWEEN 40 AND 100
                    THEN 1 END) AS passedRecords,

                COUNT(CASE
                    WHEN total_marks BETWEEN 0 AND 39
                    THEN 1 END) AS failedRecords,

                ROUND(
                    100.0 * COUNT(CASE
                        WHEN total_marks BETWEEN 40 AND 100
                        THEN 1 END)
                    /
                    NULLIF(
                        COUNT(CASE
                            WHEN total_marks BETWEEN 0 AND 100
                            THEN 1 END),
                        0
                    ),
                    2
                ) AS passPercentage

            FROM marks
            """);
    }

    // FINANCIAL ANALYTICS

    private Map<String, Object> getFinance() {

        return jdbc.queryForMap("""
            SELECT
                COUNT(*) AS totalRecords,

                ROUND(COALESCE(SUM(total_fee), 0), 2)
                    AS totalFee,

                ROUND(COALESCE(SUM(paid_amount), 0), 2)
                    AS paidAmount,

                ROUND(COALESCE(SUM(balance_amount), 0), 2)
                    AS outstandingAmount,

                COUNT(CASE
                    WHEN total_fee IS NULL
                    OR paid_amount IS NULL
                    OR balance_amount IS NULL
                    OR total_fee < 0
                    OR paid_amount < 0
                    OR balance_amount < 0
                    OR ABS(
                        total_fee
                        - paid_amount
                        - balance_amount
                    ) > 0.01
                    THEN 1 END) AS invalidRecords

            FROM fees
            """);
    }

    // LIBRARY ANALYTICS

    private Map<String, Object> getLibrary() {

        return jdbc.queryForMap("""
            SELECT
                COUNT(*) AS catalogRecords,

                COALESCE(SUM(quantity), 0)
                    AS totalBooks,

                COALESCE(SUM(available_quantity), 0)
                    AS availableBooks,

                COALESCE(
                    SUM(quantity - available_quantity),
                    0
                ) AS unavailableBooks,

                COUNT(CASE
                    WHEN quantity IS NULL
                    OR available_quantity IS NULL
                    OR quantity < 0
                    OR available_quantity < 0
                    OR available_quantity > quantity
                    THEN 1 END) AS invalidRecords

            FROM `library`
            """);
    }

    // ACCOUNT REGISTRATION ANALYTICS

    private List<Map<String, Object>> getRegistration() {

        return jdbc.queryForList("""
            SELECT
                'STUDENT' AS role,
                COUNT(*) AS totalProfiles,
                COUNT(user_id) AS registered,
                COUNT(*) - COUNT(user_id)
                    AS unregistered
            FROM students

            UNION ALL

            SELECT
                'STAFF',
                COUNT(*),
                COUNT(user_id),
                COUNT(*) - COUNT(user_id)
            FROM teachers

            UNION ALL

            SELECT
                'PARENT',
                COUNT(*),
                COUNT(user_id),
                COUNT(*) - COUNT(user_id)
            FROM parents
            """);
    }

    // STATUS DISTRIBUTION
    // Table and column names are internal constants only.

    private List<Map<String, Object>> statusCounts(
            String table, String column) {

        String sql = """
            SELECT
                COALESCE(
                    NULLIF(UPPER(TRIM(%s)), ''),
                    'UNKNOWN'
                ) AS status,
                COUNT(*) AS total
            FROM %s
            GROUP BY
                COALESCE(
                    NULLIF(UPPER(TRIM(%s)), ''),
                    'UNKNOWN'
                )
            ORDER BY total DESC, status
            """.formatted(column, table, column);

        return jdbc.queryForList(sql);
    }

    // ACTIVATION CODE ANALYTICS

    private List<Map<String, Object>> getActivationStatus() {

        return jdbc.queryForList("""
            SELECT
                activation_status AS status,
                COUNT(*) AS total
            FROM (
                SELECT
                    CASE
                        WHEN used_at IS NOT NULL
                            THEN 'USED'
                        WHEN revoked_at IS NOT NULL
                            THEN 'REVOKED'
                        WHEN expires_at IS NULL
                            THEN 'UNKNOWN'
                        WHEN expires_at <= NOW()
                            THEN 'EXPIRED'
                        ELSE 'ACTIVE'
                    END AS activation_status
                FROM account_activation_codes
            ) activation_data

            GROUP BY activation_status
            ORDER BY activation_status
            """);
    }
}