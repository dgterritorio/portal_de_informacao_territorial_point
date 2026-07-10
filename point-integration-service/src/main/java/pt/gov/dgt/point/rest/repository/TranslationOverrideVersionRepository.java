package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;

import java.util.List;

/**
 * Repository for {@link TranslationOverrideVersion}.
 * <p>
 * The "current" override for a namespace is the first element of
 * {@link #findByNamespaceOrderByIdDesc}. {@link #findAllByOrderByNamespaceAscIdDesc}
 * is used to compute, in one query, the latest version per namespace (rows
 * arrive grouped by namespace with the newest id first within each group).
 */
@Repository
public interface TranslationOverrideVersionRepository extends JpaRepository<TranslationOverrideVersion, Long> {

    List<TranslationOverrideVersion> findByNamespaceOrderByIdDesc(String namespace);

    List<TranslationOverrideVersion> findAllByOrderByNamespaceAscIdDesc();
}
