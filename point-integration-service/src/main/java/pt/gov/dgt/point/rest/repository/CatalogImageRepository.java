package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.CatalogImage;

import java.util.UUID;

@Repository
public interface CatalogImageRepository extends JpaRepository<CatalogImage, UUID> {

    /** List all images ordered by creation date descending, without loading image_data (lazy). */
    Page<CatalogImage> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /** Fetch image with image_data eagerly for serving. */
    @Query("SELECT i FROM CatalogImage i WHERE i.id = :id")
    CatalogImage findByIdWithData(UUID id);
}
