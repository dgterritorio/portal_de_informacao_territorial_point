package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.HelpPage;

/**
 * Repository for {@link HelpPage} entities.
 * <p>
 * The primary key is the page slug (e.g., "ajuda"). Standard
 * {@link JpaRepository} methods provide findById, save, and deleteById.
 */
@Repository
public interface HelpPageRepository extends JpaRepository<HelpPage, String> {
}
