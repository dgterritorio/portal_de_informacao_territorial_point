package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Singleton entity tracking the last successful RNDG catalog poll.
 * Only one row (id=1) should ever exist.
 */
@Entity
@Table(name = "rndg_poll_state")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RndgPollState {

    @Id
    @Column(nullable = false)
    @Builder.Default
    private Integer id = 1;

    @Column(name = "last_poll_at", nullable = false)
    private LocalDateTime lastPollAt;

    @Column(name = "last_change_date")
    private LocalDate lastChangeDate;

    @Column(name = "entries_fetched")
    @Builder.Default
    private Integer entriesFetched = 0;
}

