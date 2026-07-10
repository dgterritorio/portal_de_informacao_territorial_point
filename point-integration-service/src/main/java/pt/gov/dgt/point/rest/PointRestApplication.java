package pt.gov.dgt.point.rest;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Main Spring Boot application for PoInT REST API
 * Provides REST endpoints for PoInT integration platform
 */
@SpringBootApplication
@EnableScheduling
public class PointRestApplication {

    public static void main(String[] args) {
        SpringApplication.run(PointRestApplication.class, args);
    }
}

