package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.RndgPollState;

@Repository
public interface RndgPollStateRepository extends JpaRepository<RndgPollState, Integer> {

    /**
     * Retrieve the singleton poll state (id=1).
     */
    default RndgPollState getState() {
        return findById(1).orElse(null);
    }
}

