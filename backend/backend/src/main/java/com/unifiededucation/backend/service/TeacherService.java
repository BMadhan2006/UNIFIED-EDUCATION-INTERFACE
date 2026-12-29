
package com.unifiededucation.backend.service;

import java.util.List;
import java.util.Optional;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.model.Teacher;
import com.unifiededucation.backend.repository.TeacherRepository;
import com.unifiededucation.backend.repository.CourseRepository;

@Service
@PreAuthorize("hasRole('ADMIN')")
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final CourseRepository courseRepository;

    public TeacherService(
            TeacherRepository teacherRepository,
            CourseRepository courseRepository) {

        this.teacherRepository = teacherRepository;
        this.courseRepository = courseRepository;
    }

    // Create teacher

    @Transactional
    public Teacher saveTeacher(Teacher teacher) {

        validateTeacher(teacher);

        teacher.setId(null);
        teacher.setUserId(null);
        teacher.setTeacherId(
            teacher.getTeacherId().trim()
        );

        return teacherRepository.saveAndFlush(teacher);
    }

    // Get all teachers

    @Transactional(readOnly = true)
    public List<Teacher> getAllTeachers() {

        return teacherRepository.findAll();
    }

    // Get teacher by ID

    @Transactional(readOnly = true)
    public Optional<Teacher> getTeacherById(Long id) {

        return teacherRepository.findById(id);
    }

    // Secure teacher profile update

    @Transactional
    public Teacher updateTeacher(Teacher teacher) {

        validateTeacher(teacher);

        if (teacher.getId() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Teacher ID is required"
            );
        }

        Teacher existing = teacherRepository
            .findById(teacher.getId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Teacher not found"
                )
            );

        // Protect institutional identity

        if (!Objects.equals(
                existing.getTeacherId(),
                teacher.getTeacherId().trim())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Existing teacher ID cannot be changed"
            );
        }

        // Protect registered account email

        if (existing.getUserId() != null
                && !Objects.equals(
                    existing.getEmail(),
                    teacher.getEmail())) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Registered teacher email cannot "
                + "be changed through profile editing"
            );
        }

        // Protect existing course assignments

        if (!Objects.equals(
                existing.getDepartment(),
                teacher.getDepartment())
                && courseRepository.countByTeacherRefId(
                    existing.getId()) > 0) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Reassign existing courses before "
                + "changing teacher department"
            );
        }

        // Update permitted profile fields

        existing.setFullName(teacher.getFullName());
        existing.setEmail(teacher.getEmail());
        existing.setPhone(teacher.getPhone());
        existing.setDepartment(teacher.getDepartment());
        existing.setQualification(
            teacher.getQualification()
        );
        existing.setSpecialization(
            teacher.getSpecialization()
        );

        // Synchronize assigned course display names

        var assignedCourses = courseRepository
            .findByTeacherRefId(existing.getId());

        for (var course : assignedCourses) {

            course.setTeacherName(
                existing.getFullName()
            );
        }

        courseRepository.saveAll(assignedCourses);

        // Existing userId remains unchanged

        return teacherRepository.saveAndFlush(existing);
    }

    // Protect teacher deletion

    @Transactional
    public void deleteTeacher(Long id) {

        Teacher teacher = teacherRepository
            .findById(id)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Teacher not found"
                )
            );

        throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "Teacher deletion is temporarily disabled "
            + "to protect account and academic records"
        );
    }

    // Validate teacher profile

    private void validateTeacher(Teacher teacher) {

        if (teacher == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Teacher information is required"
            );
        }

        if (isBlank(teacher.getTeacherId())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Teacher ID is required"
            );
        }

        if (isBlank(teacher.getFullName())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Teacher name is required"
            );
        }

        if (isBlank(teacher.getDepartment())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Department is required"
            );
        }

        if (isBlank(teacher.getEmail())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Email is required"
            );
        }
    }

    private boolean isBlank(String value) {

        return value == null || value.isBlank();
    }
}
