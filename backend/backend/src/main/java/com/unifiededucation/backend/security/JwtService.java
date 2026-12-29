
package com.unifiededucation.backend.security;

import java.security.Key;
import java.util.Date;
import java.util.HexFormat;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final Key key;

    private static final long EXPIRATION_TIME =
            1000L * 60 * 60 * 10;

    public JwtService(
            @Value("${UEI_JWT_SECRET}") String secret) {

        if (secret == null
                || !secret.matches("[0-9a-fA-F]{64}")) {

            throw new IllegalStateException(
                    "JWT_SECRET must contain 64 hexadecimal characters"
            );
        }

        this.key = Keys.hmacShaKeyFor(
                HexFormat.of().parseHex(secret)
        );
    }

    public String generateToken(String username) {

        return Jwts.builder()
                .setSubject(username)
                .setIssuedAt(new Date())
                .setExpiration(
                        new Date(
                                System.currentTimeMillis()
                                + EXPIRATION_TIME
                        )
                )
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    public String extractUsername(String token) {

        return getClaims(token).getSubject();
    }

    public boolean validateToken(
            String token, String username) {

        Claims claims = getClaims(token);

        return username.equals(claims.getSubject())
                && claims.getExpiration().after(new Date());
    }

    private Claims getClaims(String token) {

        return Jwts.parserBuilder()
                .setSigningKey(key)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}
