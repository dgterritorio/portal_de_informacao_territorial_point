package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CmsSource;

import java.util.List;
import java.util.UUID;

@Repository
public interface CmsSourceRepository extends JpaRepository<CmsSource, UUID> {

    List<CmsSource> findAllByOrderByNameAsc();
}

