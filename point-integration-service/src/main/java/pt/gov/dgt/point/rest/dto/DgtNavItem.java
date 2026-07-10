package pt.gov.dgt.point.rest.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * A single node in the DGT website navigation tree.
 * <p>
 * Top-level items correspond to the main menu groups (A DGT, Atividades, …).
 * Their {@code children} list contains the tier-2 links rendered as dropdown items.
 * Leaf nodes have an empty (never null) children list.
 */
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record DgtNavItem(
        /** Display label as scraped from the anchor text, e.g. "Quem somos". */
        String title,
        /** Absolute URL, e.g. "https://www.dgterritorio.gov.pt/dgt/quem-somos". */
        String url,
        /** Direct children (tier-2 links). Empty for leaf nodes, never null. */
        List<DgtNavItem> children
) {
    /**
     * Compact canonical constructor — normalises a null {@code children} list to
     * an empty list. Jackson omits empty lists when serialising to Redis
     * ({@code @JsonInclude(NON_EMPTY)}), so the field is absent in the stored JSON
     * and comes back as {@code null} on deserialisation. This ensures the
     * "never null" contract is always satisfied, regardless of how the record was
     * constructed or deserialised.
     */
    public DgtNavItem {
        children = children != null ? children : List.of();
    }

    /** Convenience factory for a leaf node. */
    public static DgtNavItem leaf(String title, String url) {
        return new DgtNavItem(title, url, List.of());
    }
}

