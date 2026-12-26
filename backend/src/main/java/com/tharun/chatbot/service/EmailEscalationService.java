package com.tharun.chatbot.service;

import com.tharun.chatbot.model.EscalationRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailEscalationService {

    private static final Logger log = LoggerFactory.getLogger(EmailEscalationService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${chatbot.mail.to:}")
    private String mailTo;

    public EmailEscalationService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public boolean isConfigured() {
        return mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !mailPassword.isBlank()
                && mailSenderProvider.getIfAvailable() != null;
    }

    public boolean sendEscalation(EscalationRequest req) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (!isConfigured() || sender == null) {
            log.warn("SMTP escalation skipped — MAIL_USERNAME/MAIL_PASSWORD not configured.");
            return false;
        }
        String recipient = (mailTo != null && !mailTo.isBlank()) ? mailTo : mailUsername;
        String subject = (req.subject() != null && !req.subject().isBlank())
                ? "[MyAI Portfolio] " + req.subject().trim()
                : "[MyAI Portfolio] New message from " + req.name().trim();

        String body = """
                New message escalated from your AI Portfolio Assistant:

                From: %s <%s>
                Session: %s

                Message:
                %s
                """.formatted(
                req.name().trim(),
                req.email().trim(),
                req.sessionId() == null ? "direct-contact" : req.sessionId(),
                req.message().trim()
        );

        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(mailUsername);
        mail.setTo(recipient);
        mail.setReplyTo(req.email().trim());
        mail.setSubject(subject);
        mail.setText(body);

        sender.send(mail);
        log.info("Escalation email sent to {}", recipient);
        return true;
    }
}

