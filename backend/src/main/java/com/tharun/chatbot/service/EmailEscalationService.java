package com.tharun.chatbot.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.model.EscalationRequest;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Multi-transport, HTML-templated Email Service built to work reliably everywhere —
 * including Render Free tier (which blocks outbound SMTP ports 25/465/587).
 *
 * Transport priority:
 *   1. Brevo HTTPS API (BREVO_API_KEY)   — port 443, sends owner alert + visitor auto-reply
 *   2. Resend HTTPS API (RESEND_API_KEY) — port 443, owner alert (auto-reply if custom RESEND_FROM set)
 *   3. Gmail SMTP (MAIL_USERNAME + MAIL_PASSWORD) — port 587, auto-strips App Password spaces
 */
@Service
public class EmailEscalationService {

    private static final Logger log = LoggerFactory.getLogger(EmailEscalationService.class);
    private static final String OWNER_NAME = "Tharun Kumar Gangavarapu";

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${chatbot.mail.to:}")
    private String mailTo;

    @Value("${chatbot.mail.brevo-api-key:}")
    private String brevoApiKey;

    @Value("${chatbot.mail.resend-api-key:}")
    private String resendApiKey;

    @Value("${chatbot.mail.resend-from:onboarding@resend.dev}")
    private String resendFrom;

    @Value("${chatbot.mail.portfolio-url:https://gtk-portfolio.netlify.app}")
    private String portfolioUrl;

    @Value("${chatbot.mail.auto-reply:true}")
    private boolean autoReplyEnabled;

    public record EmailDeliveryResult(boolean sent, String provider, boolean autoReplySent, String message) {}

    public EmailEscalationService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            ObjectMapper objectMapper
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    public String getActiveProvider() {
        if (hasText(brevoApiKey)) return "brevo-https";
        if (hasText(resendApiKey)) return "resend-https";
        if (isSmtpConfigured()) return "gmail-smtp";
        return "none";
    }

    public boolean isSmtpConfigured() {
        return hasText(mailUsername)
                && hasText(stripSpaces(mailPassword))
                && mailSenderProvider != null
                && mailSenderProvider.getIfAvailable() != null;
    }

    public boolean isConfigured() {
        return !"none".equals(getActiveProvider());
    }

    public boolean sendEscalation(EscalationRequest req) {
        return sendEscalationDetailed(req).sent();
    }

    public EmailDeliveryResult sendEscalationDetailed(EscalationRequest req) {
        String recipient = resolveRecipient();
        if (!isConfigured() || !hasText(recipient)) {
            log.warn("Email service skipped — no mail transport configured (BREVO_API_KEY, RESEND_API_KEY, or SMTP).");
            return new EmailDeliveryResult(false, "none", false,
                    "Email notification service is not configured yet.");
        }

        String rawSubject = hasText(req.subject())
                ? "[Portfolio] " + req.subject().trim()
                : "[Portfolio] New message from " + req.name().trim();
        String ownerHtml = EmailTemplates.buildOwnerNotificationHtml(req, portfolioUrl, OWNER_NAME);
        String ownerText = EmailTemplates.buildOwnerPlainText(req, portfolioUrl);

        String lastError = null;

        // 1. Brevo HTTPS API (recommended for Render Free tier)
        if (hasText(brevoApiKey)) {
            try {
                String senderEmail = hasText(mailUsername) ? mailUsername.trim() : recipient;
                sendViaBrevo(senderEmail, recipient, req.email().trim(), req.name().trim(), rawSubject, ownerHtml, ownerText);
                boolean autoSent = false;
                if (autoReplyEnabled && !req.email().trim().equalsIgnoreCase(recipient)) {
                    autoSent = trySendAutoReplyBrevo(senderEmail, req);
                }
                log.info("HTML portfolio email sent via Brevo HTTPS API to {} (autoReply={})", recipient, autoSent);
                return new EmailDeliveryResult(true, "brevo-https", autoSent,
                        "Email delivered successfully.");
            } catch (Exception ex) {
                lastError = ex.getMessage();
                log.warn("Brevo HTTPS API delivery failed: {}", ex.getMessage());
            }
        }

        // 2. Resend HTTPS API (works on Render Free tier)
        if (hasText(resendApiKey)) {
            try {
                sendViaResend(recipient, req.email().trim(), rawSubject, ownerHtml, ownerText);
                boolean autoSent = false;
                boolean customDomain = hasText(resendFrom) && !resendFrom.toLowerCase().contains("onboarding@resend.dev");
                if (autoReplyEnabled && customDomain && !req.email().trim().equalsIgnoreCase(recipient)) {
                    autoSent = trySendAutoReplyResend(req);
                }
                log.info("HTML portfolio email sent via Resend HTTPS API to {} (autoReply={})", recipient, autoSent);
                return new EmailDeliveryResult(true, "resend-https", autoSent,
                        "Email delivered successfully.");
            } catch (Exception ex) {
                lastError = ex.getMessage();
                log.warn("Resend HTTPS API delivery failed: {}", ex.getMessage());
            }
        }

        // 3. Gmail SMTP fallback (works locally & on hosts allowing outbound port 587)
        if (isSmtpConfigured()) {
            try {
                JavaMailSender sender = mailSenderProvider.getIfAvailable();
                sendViaSmtp(sender, recipient, req.email().trim(), req.name().trim(), rawSubject, ownerHtml, ownerText);
                boolean autoSent = false;
                if (autoReplyEnabled && !req.email().trim().equalsIgnoreCase(recipient)) {
                    autoSent = trySendAutoReplySmtp(sender, req);
                }
                log.info("HTML portfolio email sent via Gmail SMTP to {} (autoReply={})", recipient, autoSent);
                return new EmailDeliveryResult(true, "gmail-smtp", autoSent,
                        "Email delivered successfully.");
            } catch (Exception ex) {
                lastError = ex.getMessage();
                log.warn("Gmail SMTP delivery failed: {}", ex.getMessage());
            }
        }

        String friendlyError = (lastError != null && (lastError.contains("timed out") || lastError.contains("Couldn't connect")))
                ? "SMTP port 587 is blocked on this host. Configure BREVO_API_KEY or RESEND_API_KEY (HTTPS port 443) in Render environment variables."
                : "Email delivery failed. Please verify mail provider credentials.";
        return new EmailDeliveryResult(false, getActiveProvider(), false, friendlyError);
    }

    public EmailDeliveryResult sendTestEmail(String targetEmail) {
        String recipient = hasText(targetEmail) ? targetEmail.trim() : resolveRecipient();
        EscalationRequest diagnostic = new EscalationRequest(
                "Admin Diagnostic",
                recipient,
                "Portfolio Mail Service Test",
                "Your upgraded HTML email template is live and delivering properly!\n\nTransport: " + getActiveProvider() + "\nPortfolio: " + portfolioUrl,
                "contact-form"
        );
        return sendEscalationDetailed(diagnostic);
    }

    private void sendViaBrevo(String fromEmail, String toEmail, String replyToEmail, String replyToName,
                              String subject, String htmlContent, String textContent) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("sender", Map.of("name", "Tharun Kumar Portfolio", "email", fromEmail));
        body.put("to", List.of(Map.of("email", toEmail)));
        if (hasText(replyToEmail)) {
            body.put("replyTo", hasText(replyToName)
                    ? Map.of("email", replyToEmail, "name", replyToName)
                    : Map.of("email", replyToEmail));
        }
        body.put("subject", subject);
        body.put("htmlContent", htmlContent);
        body.put("textContent", textContent);

        HttpRequest httpReq = HttpRequest.newBuilder()
                .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
                .header("Content-Type", "application/json")
                .header("accept", "application/json")
                .header("api-key", brevoApiKey.trim())
                .timeout(Duration.ofSeconds(12))
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<String> res = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Brevo HTTP " + res.statusCode() + ": " + truncate(res.body()));
        }
    }

    private boolean trySendAutoReplyBrevo(String fromEmail, EscalationRequest req) {
        try {
            String subject = "Thanks for reaching out, " + req.name().trim().split("\\s+")[0] + " — " + OWNER_NAME;
            sendViaBrevo(
                    fromEmail,
                    req.email().trim(),
                    resolveRecipient(),
                    OWNER_NAME,
                    subject,
                    EmailTemplates.buildVisitorAutoReplyHtml(req, portfolioUrl, OWNER_NAME),
                    EmailTemplates.buildVisitorAutoReplyPlainText(req, portfolioUrl, OWNER_NAME)
            );
            return true;
        } catch (Exception ex) {
            log.warn("Brevo visitor auto-reply failed (owner alert already sent): {}", ex.getMessage());
            return false;
        }
    }

    private void sendViaResend(String toEmail, String replyToEmail, String subject,
                               String htmlContent, String textContent) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("from", "Tharun Kumar Portfolio <" + resendFrom.trim() + ">");
        body.put("to", List.of(toEmail));
        if (hasText(replyToEmail)) {
            body.put("reply_to", replyToEmail);
        }
        body.put("subject", subject);
        body.put("html", htmlContent);
        body.put("text", textContent);

        HttpRequest httpReq = HttpRequest.newBuilder()
                .uri(URI.create("https://api.resend.com/emails"))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + resendApiKey.trim())
                .timeout(Duration.ofSeconds(12))
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<String> res = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Resend HTTP " + res.statusCode() + ": " + truncate(res.body()));
        }
    }

    private boolean trySendAutoReplyResend(EscalationRequest req) {
        try {
            String subject = "Thanks for reaching out, " + req.name().trim().split("\\s+")[0] + " — " + OWNER_NAME;
            sendViaResend(
                    req.email().trim(),
                    resolveRecipient(),
                    subject,
                    EmailTemplates.buildVisitorAutoReplyHtml(req, portfolioUrl, OWNER_NAME),
                    EmailTemplates.buildVisitorAutoReplyPlainText(req, portfolioUrl, OWNER_NAME)
            );
            return true;
        } catch (Exception ex) {
            log.warn("Resend visitor auto-reply failed: {}", ex.getMessage());
            return false;
        }
    }

    private void sendViaSmtp(JavaMailSender sender, String toEmail, String replyToEmail, String replyToName,
                             String subject, String htmlContent, String textContent) throws Exception {
        if (sender instanceof JavaMailSenderImpl impl) {
            String cleaned = stripSpaces(mailPassword);
            if (hasText(cleaned) && !cleaned.equals(impl.getPassword())) {
                impl.setPassword(cleaned);
            }
        }
        MimeMessage mime = sender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
        helper.setFrom(new InternetAddress(mailUsername.trim(), "Tharun Kumar Portfolio", StandardCharsets.UTF_8.name()));
        helper.setTo(toEmail);
        if (hasText(replyToEmail)) {
            helper.setReplyTo(hasText(replyToName)
                    ? new InternetAddress(replyToEmail, replyToName, StandardCharsets.UTF_8.name())
                    : new InternetAddress(replyToEmail));
        }
        helper.setSubject(subject);
        helper.setText(textContent, htmlContent);
        sender.send(mime);
    }

    private boolean trySendAutoReplySmtp(JavaMailSender sender, EscalationRequest req) {
        try {
            String subject = "Thanks for reaching out, " + req.name().trim().split("\\s+")[0] + " — " + OWNER_NAME;
            sendViaSmtp(
                    sender,
                    req.email().trim(),
                    resolveRecipient(),
                    OWNER_NAME,
                    subject,
                    EmailTemplates.buildVisitorAutoReplyHtml(req, portfolioUrl, OWNER_NAME),
                    EmailTemplates.buildVisitorAutoReplyPlainText(req, portfolioUrl, OWNER_NAME)
            );
            return true;
        } catch (Exception ex) {
            log.warn("SMTP visitor auto-reply failed (owner alert already sent): {}", ex.getMessage());
            return false;
        }
    }

    private String resolveRecipient() {
        return hasText(mailTo) ? mailTo.trim() : (hasText(mailUsername) ? mailUsername.trim() : "");
    }

    static String stripSpaces(String raw) {
        return raw == null ? "" : raw.replaceAll("\\s+", "");
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static String truncate(String s) {
        if (s == null) return "";
        return s.length() <= 240 ? s : s.substring(0, 240) + "...";
    }
}
