package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import pt.gov.dgt.point.rest.dto.PlannedImprovementDto;
import pt.gov.dgt.point.rest.entity.PlannedImprovement;
import pt.gov.dgt.point.rest.repository.PlannedImprovementRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PlannedImprovementService")
class PlannedImprovementServiceTest {

    @Mock
    private PlannedImprovementRepository plannedImprovementRepository;

    private PlannedImprovementService service;

    @BeforeEach
    void setUp() {
        service = new PlannedImprovementService(plannedImprovementRepository);
    }

    @Nested
    @DisplayName("createImprovement")
    class CreateImprovement {

        @Test
        @DisplayName("should create improvement with PLANNED status")
        void shouldCreateImprovementWithPlannedStatus() {
            PlannedImprovementDto dto = PlannedImprovementDto.builder()
                    .title("Add dark mode")
                    .description("Implement dark mode theme")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.HIGH)
                    .targetVersion("2.0")
                    .estimatedEffort("2 weeks")
                    .assignedTo("dev-team")
                    .notes("User requested")
                    .build();

            ArgumentCaptor<PlannedImprovement> captor = ArgumentCaptor.forClass(PlannedImprovement.class);
            when(plannedImprovementRepository.save(captor.capture())).thenAnswer(invocation -> {
                PlannedImprovement entity = invocation.getArgument(0);
                entity.setId(1L);
                return entity;
            });

            PlannedImprovementDto result = service.createImprovement(dto, "admin-user");

            assertThat(result).isNotNull();
            PlannedImprovement saved = captor.getValue();
            assertThat(saved.getTitle()).isEqualTo("Add dark mode");
            assertThat(saved.getDescription()).isEqualTo("Implement dark mode theme");
            assertThat(saved.getImprovementType()).isEqualTo(PlannedImprovement.ImprovementType.FEATURE);
            assertThat(saved.getPriority()).isEqualTo(PlannedImprovement.ImprovementPriority.HIGH);
            assertThat(saved.getStatus()).isEqualTo(PlannedImprovement.ImprovementStatus.PLANNED);
            assertThat(saved.getCreatedBy()).isEqualTo("admin-user");
            assertThat(saved.getTargetVersion()).isEqualTo("2.0");
        }
    }

    @Nested
    @DisplayName("getImprovement")
    class GetImprovement {

        @Test
        @DisplayName("should return improvement when found")
        void shouldReturnImprovementWhenFound() {
            PlannedImprovement entity = PlannedImprovement.builder()
                    .id(1L)
                    .title("Test improvement")
                    .description("Description")
                    .improvementType(PlannedImprovement.ImprovementType.ENHANCEMENT)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.PLANNED)
                    .createdBy("admin")
                    .build();

            when(plannedImprovementRepository.findById(1L)).thenReturn(Optional.of(entity));

            PlannedImprovementDto result = service.getImprovement(1L);

            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getTitle()).isEqualTo("Test improvement");
        }

        @Test
        @DisplayName("should return null when not found")
        void shouldReturnNullWhenNotFound() {
            when(plannedImprovementRepository.findById(999L)).thenReturn(Optional.empty());

            PlannedImprovementDto result = service.getImprovement(999L);

            assertThat(result).isNull();
        }
    }

    @Nested
    @DisplayName("getAllImprovements")
    class GetAllImprovements {

        @Test
        @DisplayName("should return paged improvements")
        void shouldReturnPagedImprovements() {
            Pageable pageable = PageRequest.of(0, 10);
            List<PlannedImprovement> improvements = List.of(
                    PlannedImprovement.builder().id(1L).title("First").description("D1")
                            .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                            .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                            .status(PlannedImprovement.ImprovementStatus.PLANNED)
                            .createdBy("admin").build(),
                    PlannedImprovement.builder().id(2L).title("Second").description("D2")
                            .improvementType(PlannedImprovement.ImprovementType.BUG_FIX)
                            .priority(PlannedImprovement.ImprovementPriority.HIGH)
                            .status(PlannedImprovement.ImprovementStatus.IN_PROGRESS)
                            .createdBy("admin").build()
            );
            Page<PlannedImprovement> page = new PageImpl<>(improvements, pageable, 2);

            when(plannedImprovementRepository.findAll(pageable)).thenReturn(page);

            Page<PlannedImprovementDto> result = service.getAllImprovements(pageable);

            assertThat(result.getTotalElements()).isEqualTo(2);
            assertThat(result.getContent()).hasSize(2);
            assertThat(result.getContent().get(0).getTitle()).isEqualTo("First");
            assertThat(result.getContent().get(1).getTitle()).isEqualTo("Second");
        }
    }

    @Nested
    @DisplayName("searchImprovements")
    class SearchImprovements {

        @Test
        @DisplayName("should search improvements by query")
        void shouldSearchImprovementsByQuery() {
            Pageable pageable = PageRequest.of(0, 10);
            List<PlannedImprovement> improvements = List.of(
                    PlannedImprovement.builder().id(1L).title("Dark mode").description("Theme")
                            .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                            .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                            .status(PlannedImprovement.ImprovementStatus.PLANNED)
                            .createdBy("admin").build()
            );
            Page<PlannedImprovement> page = new PageImpl<>(improvements, pageable, 1);

            when(plannedImprovementRepository.searchImprovements("dark", pageable)).thenReturn(page);

            Page<PlannedImprovementDto> result = service.searchImprovements("dark", pageable);

            assertThat(result.getTotalElements()).isEqualTo(1);
            assertThat(result.getContent().get(0).getTitle()).isEqualTo("Dark mode");
        }
    }

    @Nested
    @DisplayName("getImprovementsByStatus")
    class GetImprovementsByStatus {

        @Test
        @DisplayName("should filter improvements by status")
        void shouldFilterImprovementsByStatus() {
            Pageable pageable = PageRequest.of(0, 10);
            List<PlannedImprovement> improvements = List.of(
                    PlannedImprovement.builder().id(1L).title("In progress item").description("D")
                            .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                            .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                            .status(PlannedImprovement.ImprovementStatus.IN_PROGRESS)
                            .createdBy("admin").build()
            );
            Page<PlannedImprovement> page = new PageImpl<>(improvements, pageable, 1);

            when(plannedImprovementRepository.findByStatus(PlannedImprovement.ImprovementStatus.IN_PROGRESS, pageable))
                    .thenReturn(page);

            Page<PlannedImprovementDto> result = service.getImprovementsByStatus(
                    PlannedImprovement.ImprovementStatus.IN_PROGRESS, pageable);

            assertThat(result.getTotalElements()).isEqualTo(1);
            assertThat(result.getContent().get(0).getStatus()).isEqualTo(PlannedImprovement.ImprovementStatus.IN_PROGRESS);
        }
    }

    @Nested
    @DisplayName("updateImprovement")
    class UpdateImprovement {

        @Test
        @DisplayName("should update improvement fields")
        void shouldUpdateImprovementFields() {
            PlannedImprovement existing = PlannedImprovement.builder()
                    .id(1L)
                    .title("Old title")
                    .description("Old desc")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.PLANNED)
                    .createdBy("admin")
                    .build();

            PlannedImprovementDto dto = PlannedImprovementDto.builder()
                    .title("New title")
                    .description("New desc")
                    .improvementType(PlannedImprovement.ImprovementType.ENHANCEMENT)
                    .priority(PlannedImprovement.ImprovementPriority.HIGH)
                    .status(PlannedImprovement.ImprovementStatus.PLANNED)
                    .build();

            when(plannedImprovementRepository.findById(1L)).thenReturn(Optional.of(existing));
            when(plannedImprovementRepository.save(any(PlannedImprovement.class))).thenAnswer(invocation -> invocation.getArgument(0));

            PlannedImprovementDto result = service.updateImprovement(1L, dto);

            assertThat(result).isNotNull();
            assertThat(result.getTitle()).isEqualTo("New title");
            assertThat(result.getDescription()).isEqualTo("New desc");
        }

        @Test
        @DisplayName("should set startedAt when status changes to IN_PROGRESS")
        void shouldSetStartedAtWhenStatusChangesToInProgress() {
            PlannedImprovement existing = PlannedImprovement.builder()
                    .id(1L).title("Test").description("D")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.PLANNED)
                    .createdBy("admin")
                    .build();

            PlannedImprovementDto dto = PlannedImprovementDto.builder()
                    .title("Test").description("D")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.IN_PROGRESS)
                    .build();

            when(plannedImprovementRepository.findById(1L)).thenReturn(Optional.of(existing));
            when(plannedImprovementRepository.save(any(PlannedImprovement.class))).thenAnswer(invocation -> invocation.getArgument(0));

            PlannedImprovementDto result = service.updateImprovement(1L, dto);

            assertThat(result.getStartedAt()).isNotNull();
        }

        @Test
        @DisplayName("should set completedAt when status changes to COMPLETED")
        void shouldSetCompletedAtWhenStatusChangesToCompleted() {
            PlannedImprovement existing = PlannedImprovement.builder()
                    .id(1L).title("Test").description("D")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.IN_PROGRESS)
                    .startedAt(LocalDateTime.now().minusDays(1))
                    .createdBy("admin")
                    .build();

            PlannedImprovementDto dto = PlannedImprovementDto.builder()
                    .title("Test").description("D")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.COMPLETED)
                    .build();

            when(plannedImprovementRepository.findById(1L)).thenReturn(Optional.of(existing));
            when(plannedImprovementRepository.save(any(PlannedImprovement.class))).thenAnswer(invocation -> invocation.getArgument(0));

            PlannedImprovementDto result = service.updateImprovement(1L, dto);

            assertThat(result.getCompletedAt()).isNotNull();
        }

        @Test
        @DisplayName("should not overwrite startedAt if already set")
        void shouldNotOverwriteStartedAtIfAlreadySet() {
            LocalDateTime originalStartedAt = LocalDateTime.now().minusDays(5);
            PlannedImprovement existing = PlannedImprovement.builder()
                    .id(1L).title("Test").description("D")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.IN_PROGRESS)
                    .startedAt(originalStartedAt)
                    .createdBy("admin")
                    .build();

            PlannedImprovementDto dto = PlannedImprovementDto.builder()
                    .title("Test").description("D")
                    .improvementType(PlannedImprovement.ImprovementType.FEATURE)
                    .priority(PlannedImprovement.ImprovementPriority.NORMAL)
                    .status(PlannedImprovement.ImprovementStatus.IN_PROGRESS)
                    .build();

            when(plannedImprovementRepository.findById(1L)).thenReturn(Optional.of(existing));
            when(plannedImprovementRepository.save(any(PlannedImprovement.class))).thenAnswer(invocation -> invocation.getArgument(0));

            PlannedImprovementDto result = service.updateImprovement(1L, dto);

            assertThat(result.getStartedAt()).isEqualTo(originalStartedAt);
        }

        @Test
        @DisplayName("should return null when improvement not found")
        void shouldReturnNullWhenImprovementNotFound() {
            when(plannedImprovementRepository.findById(999L)).thenReturn(Optional.empty());

            PlannedImprovementDto result = service.updateImprovement(999L, PlannedImprovementDto.builder().build());

            assertThat(result).isNull();
        }
    }

    @Nested
    @DisplayName("deleteImprovement")
    class DeleteImprovement {

        @Test
        @DisplayName("should delete improvement and return true when exists")
        void shouldDeleteImprovementAndReturnTrue() {
            when(plannedImprovementRepository.existsById(1L)).thenReturn(true);

            boolean result = service.deleteImprovement(1L);

            assertThat(result).isTrue();
            verify(plannedImprovementRepository).deleteById(1L);
        }

        @Test
        @DisplayName("should return false when improvement does not exist")
        void shouldReturnFalseWhenNotExists() {
            when(plannedImprovementRepository.existsById(999L)).thenReturn(false);

            boolean result = service.deleteImprovement(999L);

            assertThat(result).isFalse();
            verify(plannedImprovementRepository, never()).deleteById(any());
        }
    }

    @Nested
    @DisplayName("getStatistics")
    class GetStatistics {

        @Test
        @DisplayName("should return correct statistics")
        void shouldReturnCorrectStatistics() {
            when(plannedImprovementRepository.count()).thenReturn(10L);
            when(plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.PLANNED)).thenReturn(4L);
            when(plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.IN_PROGRESS)).thenReturn(3L);
            when(plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.COMPLETED)).thenReturn(3L);

            PlannedImprovementService.ImprovementStatistics stats = service.getStatistics();

            assertThat(stats.total()).isEqualTo(10L);
            assertThat(stats.planned()).isEqualTo(4L);
            assertThat(stats.inProgress()).isEqualTo(3L);
            assertThat(stats.completed()).isEqualTo(3L);
        }

        @Test
        @DisplayName("should return zero counts when no improvements exist")
        void shouldReturnZeroCountsWhenNoImprovements() {
            when(plannedImprovementRepository.count()).thenReturn(0L);
            when(plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.PLANNED)).thenReturn(0L);
            when(plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.IN_PROGRESS)).thenReturn(0L);
            when(plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.COMPLETED)).thenReturn(0L);

            PlannedImprovementService.ImprovementStatistics stats = service.getStatistics();

            assertThat(stats.total()).isZero();
            assertThat(stats.planned()).isZero();
            assertThat(stats.inProgress()).isZero();
            assertThat(stats.completed()).isZero();
        }
    }
}