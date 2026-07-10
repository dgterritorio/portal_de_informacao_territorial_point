package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CmsPage;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CmsPageRepository extends JpaRepository<CmsPage, UUID> {

    /** Ordered list of pages that appear in the header navigation. */
    List<CmsPage> findByNavEnabledTrueAndEnabledTrueOrderByNavOrderAsc();

    /** All pages ordered by nav position (for admin management). */
    List<CmsPage> findAllByOrderByNavOrderAsc();

    /** Lookup a single enabled page by its URL slug. */
    Optional<CmsPage> findBySlugAndEnabledTrue(String slug);
}
