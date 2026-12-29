
package com.unifiededucation.backend.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.Parent;

@Repository
public interface ParentRepository
        extends JpaRepository<Parent, Long> {

    Optional<Parent> findByParentId(String parentId);

    Optional<Parent> findByEmail(String email);

    Optional<Parent> findByUserId(Long userId);

    Optional<Parent> findByStudentRefId(Long studentRefId);

    boolean existsByUserId(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Parent> findOneByParentId(String parentId);
}
