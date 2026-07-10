package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.InfoSystem;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface InfoSystemRepository extends JpaRepository<InfoSystem, UUID> {

    /** All systems ordered by menu position (for admin management). */
    List<InfoSystem> findAllByOrderByMenuOrderAsc();

    /** Menu-enabled and page-enabled systems ordered by menu position (for public menu). */
    List<InfoSystem> findByMenuEnabledTrueAndPageEnabledTrueOrderByMenuOrderAsc();

    /** Lookup a single enabled system by its URL slug. */
    Optional<InfoSystem> findBySlugAndPageEnabledTrue(String slug);

    /** Check if a slug already exists (for uniqueness validation). */
    boolean existsBySlug(String slug);

    /** Check if a slug already exists for a different id (for update validation). */
    boolean existsBySlugAndIdNot(String slug, UUID id);
}