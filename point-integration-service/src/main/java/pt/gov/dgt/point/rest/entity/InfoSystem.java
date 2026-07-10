package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * JPA entity representing an information system entry in the
 * "Sistemas de Informa&ccedil;&atilde;o" dropdown menu and its detail page.
 */
@Entity
@Table(name = "info_system")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InfoSystem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @Column(nullable = false, length = 50)
    private String acronym;

    @Column(name = "full_name", nullable = false, length = 500)
    private String fullName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "system_url", length = 2048)
    private String systemUrl;

    @Column(name = "logo_src", length = 2048)
    private String logoSrc;

    @Column(name = "icon_key", length = 50)
    private String iconKey;

    @Column(name = "menu_description", length = 500)
    private String menuDescription;

    @Column(name = "menu_order", nullable = false)
    @Builder.Default
    private Integer menuOrder = 0;

    @Column(name = "menu_enabled", nullable = false)
    @Builder.Default
    private Boolean menuEnabled = true;

    @Column(name = "page_enabled", nullable = false)
    @Builder.Default
    private Boolean pageEnabled = true;

    @Column(name = "slot_id", length = 255)
    private String slotId;

    @OneToMany(mappedBy = "system", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("displayOrder ASC")
    @Builder.Default
    private List<InfoSystemNavItem> navItems = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}