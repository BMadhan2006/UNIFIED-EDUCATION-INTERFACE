
package com.unifiededucation.backend.service;

import java.util.List;
import java.util.Optional;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.model.Course;
import com.unifiededucation.backend.model.Teacher;
import com.unifiededucation.backend.repository.CourseRepository;
import com.unifiededucation.backend.repository.TeacherRepository;

@Service
@PreAuthorize("hasRole('ADMIN')")
public class CourseService {

    private final CourseRepository courseRepository;
    private final TeacherRepository teacherRepository;

    public CourseService(
            CourseRepository courseRepository,
            TeacherRepository teacherRepository) {

        this.courseRepository = courseRepository;
        this.teacherRepository = teacherRepository;
    }

    // Create a new course

    @Transactional
    public Course saveCourse(Course course) {

        validateCourse(course);

        course.setId(null);
        course.setCourseCode(course.getCourseCode().trim());

        assignTeacher(course);

        return courseRepository.saveAndFlush(course);
    }

    // Retrieve all courses

    @Transactional(readOnly = true)
    public List<Course> getAllCourses() {

        return courseRepository.findAll();
    }

    // Retrieve a single course

    @Transactional(readOnly = true)
    public Optional<Course> getCourseById(Long id) {

        return courseRepository.findById(id);
    }

    // Secure course update

    @Transactional
    public Course updateCourse(Course course) {

        validateCourse(course);

        if (course.getId() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Course ID is required"
            );
        }

        Course existing = courseRepository
            .findById(course.getId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Course not found"
                )
            );

        // Protect existing course identity

        if (!existing.getCourseCode().equals(
                course.getCourseCode().trim())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Existing course code cannot be changed"
            );
        }

        boolean assignmentChanged =
            !Objects.equals(
                normalize(existing.getTeacherName()),
                normalize(course.getTeacherName())
            )
            ||
            !Objects.equals(
                normalize(existing.getDepartment()),
                normalize(course.getDepartment())
            );

        existing.setCourseName(course.getCourseName());
        existing.setDescription(course.getDescription());
        existing.setCredits(course.getCredits());
        existing.setSemester(course.getSemester());
        existing.setDepartment(course.getDepartment());

        if (assignmentChanged) {

            existing.setTeacherName(course.getTeacherName());

            assignTeacher(existing);
        }

        return courseRepository.saveAndFlush(existing);
    }

    // Temporarily protect course deletion

    @Transactional
    public void deleteCourse(Long id) {

        if (!courseRepository.existsById(id)) {

            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Course not found"
            );
        }

        throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "Course deletion is temporarily disabled "
            + "to protect related academic records"
        );
    }

    // Validate course information

    private void validateCourse(Course course) {

        if (course == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Course information is required"
            );
        }

        if (isBlank(course.getCourseCode())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Course code is required"
            );
        }

        if (isBlank(course.getCourseName())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Course name is required"
            );
        }

        if (isBlank(course.getDepartment())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Department is required"
            );
        }

        if (course.getCredits() == null
                || course.getCredits() < 0) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid course credits"
            );
        }

        if (course.getSemester() == null
                || course.getSemester() < 1
                || course.getSemester() > 8) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Semester must be between 1 and 8"
            );
        }
    }

    // Resolve teacher identity on the server

    private void assignTeacher(Course course) {

        String teacherName = normalize(
            course.getTeacherName()
        );

        String department = normalize(
            course.getDepartment()
        );

        if (teacherName.isEmpty()) {

            course.setTeacherName(null);
            course.setTeacherRefId(null);

            return;
        }

        List<Teacher> matches = teacherRepository
            .findAll()
            .stream()
            .filter(teacher ->
                normalize(teacher.getFullName())
                    .equalsIgnoreCase(teacherName)
                &&
                normalize(teacher.getDepartment())
                    .equalsIgnoreCase(department)
            )
            .toList();

        if (matches.size() != 1) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Select a valid teacher from the "
                + "course department"
            );
        }

        Teacher teacher = matches.get(0);

        course.setTeacherRefId(teacher.getId());
        course.setTeacherName(teacher.getFullName());
        course.setDepartment(teacher.getDepartment());
    }

    private boolean isBlank(String value) {

        return value == null || value.isBlank();
    }

    private String normalize(String value) {

        return value == null ? "" : value.trim();
    }
}
