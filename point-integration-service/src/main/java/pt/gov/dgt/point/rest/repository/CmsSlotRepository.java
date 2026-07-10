package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CmsSlot;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CmsSlotRepository extends JpaRepository<CmsSlot, UUID> {

    Optional<CmsSlot> findBySlotIdAndEnabledTrue(String slotId);

    Optional<CmsSlot> findBySlotId(String slotId);

    List<CmsSlot> findAllByOrderBySlotIdAsc();
}

