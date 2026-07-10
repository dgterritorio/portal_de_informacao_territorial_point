package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.entity.UserAlert;
import pt.gov.dgt.point.rest.repository.UserAlertRepository;

import java.util.List;

/**
 * Service for triggering alerts based on events.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AlertTriggerService {

    private final UserAlertRepository userAlertRepository;
    private final AlertNotificationService alertNotificationService;

    /**
     * Trigger alerts for data service update.
     *
     * @param dataServiceId the ID of the updated data service
     * @param dataServiceName the name of the updated data service
     */
    @Transactional
    public void triggerDataServiceUpdateAlerts(String dataServiceId, String dataServiceName) {
        log.info("Triggering alerts for data service update: {} ({})", dataServiceName, dataServiceId);

        // Find all active alerts for this data service with IMMEDIATE frequency
        List<UserAlert> immediateAlerts = userAlertRepository.findByDataServiceIdAndIsActiveTrue(dataServiceId)
                .stream()
                .filter(alert -> alert.getNotificationFrequency() == UserAlert.NotificationFrequency.IMMEDIATE)
                .toList();

        log.info("Found {} immediate alerts for data service: {}", immediateAlerts.size(), dataServiceId);

        for (UserAlert alert : immediateAlerts) {
            String subject = String.format("Atualização: %s", dataServiceName);
            String content = String.format(
                    "O serviço de dados '%s' foi atualizado.\n\n" +
                    "Esta é uma notificação automática do seu alerta '%s'.",
                    dataServiceName,
                    alert.getName()
            );

            alertNotificationService.sendNotification(alert, subject, content);
        }

        log.info("Triggered {} immediate notifications for data service update", immediateAlerts.size());
    }

    /**
     * Trigger alerts for new theme publication.
     *
     * @param themeCategory the category of the new publication
     * @param publicationTitle the title of the new publication
     * @param publicationId the ID of the new publication
     */
    @Transactional
    public void triggerThemePublicationAlerts(
            String themeCategory,
            String publicationTitle,
            String publicationId) {

        log.info("Triggering alerts for new publication in theme: {}", themeCategory);

        // Find all active alerts for this theme with IMMEDIATE frequency
        List<UserAlert> immediateAlerts = userAlertRepository.findByThemeCategoryAndIsActiveTrue(themeCategory)
                .stream()
                .filter(alert -> alert.getNotificationFrequency() == UserAlert.NotificationFrequency.IMMEDIATE)
                .toList();

        log.info("Found {} immediate alerts for theme: {}", immediateAlerts.size(), themeCategory);

        for (UserAlert alert : immediateAlerts) {
            String subject = String.format("Nova Publicação: %s", publicationTitle);
            String content = String.format(
                    "Foi publicado um novo serviço no tema '%s':\n\n" +
                    "Título: %s\n" +
                    "ID: %s\n\n" +
                    "Esta é uma notificação automática do seu alerta '%s'.",
                    getCategoryDisplayName(themeCategory),
                    publicationTitle,
                    publicationId,
                    alert.getName()
            );

            alertNotificationService.sendNotification(alert, subject, content);
        }

        log.info("Triggered {} immediate notifications for theme publication", immediateAlerts.size());
    }

    /**
     * Process daily digest alerts.
     * This should be called by a scheduled job once per day.
     */
    @Transactional
    public void processDailyDigests() {
        log.info("Processing daily digest alerts");

        List<UserAlert> dailyAlerts = userAlertRepository.findDailyAlertsToProcess();
        log.info("Found {} daily alerts to process", dailyAlerts.size());

        for (UserAlert alert : dailyAlerts) {
            String subject = String.format("Resumo Diário: %s", alert.getName());
            String content = buildDigestContent(alert, "diário");

            alertNotificationService.sendNotification(alert, subject, content);
        }

        log.info("Processed {} daily digest notifications", dailyAlerts.size());
    }

    /**
     * Process weekly digest alerts.
     * This should be called by a scheduled job once per week.
     */
    @Transactional
    public void processWeeklyDigests() {
        log.info("Processing weekly digest alerts");

        List<UserAlert> weeklyAlerts = userAlertRepository.findWeeklyAlertsToProcess();
        log.info("Found {} weekly alerts to process", weeklyAlerts.size());

        for (UserAlert alert : weeklyAlerts) {
            String subject = String.format("Resumo Semanal: %s", alert.getName());
            String content = buildDigestContent(alert, "semanal");

            alertNotificationService.sendNotification(alert, subject, content);
        }

        log.info("Processed {} weekly digest notifications", weeklyAlerts.size());
    }

    /**
     * Build digest content for an alert.
     */
    private String buildDigestContent(UserAlert alert, String frequency) {
        // TODO: Implement actual digest content based on collected events
        return String.format(
                "Resumo %s do seu alerta '%s'.\n\n" +
                "Este é o seu resumo %s de atualizações.\n\n" +
                "Para mais detalhes, aceda à plataforma PoInT.",
                frequency,
                alert.getName(),
                frequency
        );
    }

    /**
     * Get display name for category.
     */
    private String getCategoryDisplayName(String category) {
        if (category == null) return "Desconhecido";
        return switch (category) {
            case "CADASTRO" -> "Cadastro";
            case "CARTOGRAFIA" -> "Cartografia";
            case "ORDENAMENTO_TERRITORIO" -> "Ordenamento do Territ\u00f3rio";
            case "SNIG" -> "SNIG";
            case "SMOS" -> "SMOS";
            case "FOTOGRAFIA_AEREA" -> "Fotografia A\u00e9rea";
            case "GEODESIA" -> "Geodesia";
            case "SNIT" -> "SNIT";
            case "CARTOGRAFIA_ANTIGA" -> "Cartografia Antiga";
            case "DGT" -> "DGT";
            case "APA" -> "APA";
            case "MERA_COMUNICACAO_PREVIA" -> "Mera Comunica\u00e7\u00e3o Pr\u00e9via";
            case "FORA_AMBITO_DGT" -> "Fora do \u00e2mbito DGT";
            case "OUTROS" -> "Outros";
            default -> category;
        };
    }
}

