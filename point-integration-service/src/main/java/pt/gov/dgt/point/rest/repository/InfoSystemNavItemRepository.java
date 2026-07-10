package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.InfoSystemNavItem;

import java.util.List;
import java.util.UUID;

@Repository
public interface InfoSystemNavItemRepository extends JpaRepository<InfoSystemNavItem, UUID> {

    /** Nav items for a system, ordered by display position (for public pages). */
    List<InfoSystemNavItem> findBySystemIdAndEnabledTrueOrderByDisplayOrderAsc(UUID systemId);

    /** All nav items for a system, ordered by display position (for admin). */
    List<InfoSystemNavItem> findBySystemIdOrderByDisplayOrderAsc(UUID systemId);
}