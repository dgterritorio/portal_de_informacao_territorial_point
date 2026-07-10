package pt.gov.dgt.point.rest.service;

import freemarker.template.Configuration;
import freemarker.template.Template;
import freemarker.template.TemplateException;
import freemarker.template.TemplateExceptionHandler;
import java.text.MessageFormat;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.entity.AlertNotification;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.StringWriter;
import java.util.Map;

/**
 * Renders FreeMarker templates for RNDG catalog update notifications.
 * <p>
 * Templates are resolved from {@code classpath:/templates/rndg/{channel}/{templateName}.ftl}.
 * Supported channels: {@code email}, {@code in_app}, {@code sms}, {@code spne}.
 * </p>
 */
@Service
@Slf4j
public class RndgTemplateService {

    public static final String TEMPLATES_RNDG = "templates/rndg";
    public static final String UTF_8 = "UTF-8";
    private Configuration freemarkerConfig;

    @PostConstruct
    void init() {
        freemarkerConfig = new Configuration(Configuration.VERSION_2_3_33);
        freemarkerConfig.setClassLoaderForTemplateLoading(
                getClass().getClassLoader(), TEMPLATES_RNDG);
        freemarkerConfig.setDefaultEncoding(UTF_8);
        freemarkerConfig.setTemplateExceptionHandler(TemplateExceptionHandler.RETHROW_HANDLER);
        freemarkerConfig.setLogTemplateExceptions(false);
    }

    /**
     * Renders a notification body template for the given channel and type.
     *
     * @param channel      the notification channel (e.g. {@link AlertNotification.NotificationChannel#EMAIL})
     * @param templateName the template file base name (e.g. {@code "record_update"} or {@code "category_update"})
     * @param model        the data model passed into the template
     * @return rendered content string
     */
    public String render(AlertNotification.NotificationChannel channel,
                         String templateName,
                         Map<String, Object> model) {
        String channelDir = channelDir(channel);
        String path = MessageFormat.format("{0}/{1}.ftl", channelDir, templateName);
        try {
            Template tpl = freemarkerConfig.getTemplate(path);
            StringWriter out = new StringWriter();
            tpl.process(model, out);
            return out.toString();
        } catch (IOException | TemplateException e) {
            log.error("Failed to render RNDG template '{}': {}", path, e.getMessage());
            // Fall back to a minimal plain-text representation
            return model.getOrDefault("fallback", "Notification: " + templateName).toString();
        }
    }

    private static String channelDir(AlertNotification.NotificationChannel channel) {
        return switch (channel) {
            case EMAIL -> "email";
            case IN_APP -> "in_app";
            case SMS -> "sms";
            case SPNE -> "spne";
        };
    }
}

