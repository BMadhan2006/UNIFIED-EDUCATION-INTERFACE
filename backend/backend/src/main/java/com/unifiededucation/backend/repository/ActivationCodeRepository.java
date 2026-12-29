
package com.unifiededucation.backend.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.unifiededucation.backend.model.ActivationCode;

@Repository
public interface ActivationCodeRepository
        extends JpaRepository<ActivationCode, Long> {

    Optional<ActivationCode> findByRoleAndProfileId(
            String role, Long profileId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT a FROM ActivationCode a
        WHERE a.role = :role
        AND a.profileId = :profileId
        """)
    Optional<ActivationCode> findForUpdate(
            @Param("role") String role,
            @Param("profileId") Long profileId);
}
