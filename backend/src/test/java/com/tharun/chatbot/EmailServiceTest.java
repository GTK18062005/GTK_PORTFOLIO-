package com.tharun.chatbot;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.model.EscalationRequest;
import com.tharun.chatbot.service.EmailEscalationService;
import com.tharun.chatbot.service.EmailTemplates;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class EmailServiceTest {

    @Test
    void ownerHtmlTemplateRendersSafelyAndEscapesUserInput() {
        EscalationRequest req = new EscalationRequest(
                "Priya <script>alert(1)</script>",
                "priya@example.com",
                "Backend Interview & Role",
                "Hello Tharun,\n<b>Excited</b> to connect!",
                "contact-form"
        );
        String html = EmailTemplates.buildOwnerNotificationHtml(req, "https://gtk-portfolio.netlify.app", "Tharun Kumar Gangavarapu");

        assertTrue(html.contains("NEW PORTFOLIO INQUIRY"));
        assertTrue(html.contains("Reply to Priya"));
        assertTrue(html.contains("#ff4d24"));
        assertTrue(html.contains("&lt;script&gt;alert(1)&lt;/script&gt;"));
        assertFalse(html.contains("<script>"));
        assertTrue(html.contains("Hello Tharun,<br/>&lt;b&gt;Excited&lt;/b&gt; to connect!"));
    }

    @Test
    void visitorAutoReplyTemplateIncludesSummaryAndLinks() {
        EscalationRequest req = new EscalationRequest(
                "Arjun Rao",
                "arjun@example.com",
                "Java Developer Role",
                "Are you available for an interview next week?",
                "sess-abc123"
        );
        String html = EmailTemplates.buildVisitorAutoReplyHtml(req, "https://gtk-portfolio.netlify.app", "Tharun Kumar Gangavarapu");

        assertTrue(html.contains("Thanks for reaching out, Arjun!"));
        assertTrue(html.contains("Java Developer Role"));
        assertTrue(html.contains("https://github.com/GTK18062005"));
    }

    @Test
    void detectsProviderPriorityWithoutLeakingSecrets() {
        StaticListableBeanFactory bf = new StaticListableBeanFactory();
        EmailEscalationService service = new EmailEscalationService(
                bf.getBeanProvider(JavaMailSender.class),
                new ObjectMapper()
        );
        assertEquals("none", service.getActiveProvider());
        assertFalse(service.isConfigured());

        ReflectionTestUtils.setField(service, "resendApiKey", "re_test_key");
        assertEquals("resend-https", service.getActiveProvider());
        assertTrue(service.isConfigured());

        ReflectionTestUtils.setField(service, "brevoApiKey", "xkeysib-test");
        assertEquals("brevo-https", service.getActiveProvider());
    }

    @Test
    void unconfiguredServiceReturnsCleanResult() {
        StaticListableBeanFactory bf = new StaticListableBeanFactory();
        EmailEscalationService service = new EmailEscalationService(
                bf.getBeanProvider(JavaMailSender.class),
                new ObjectMapper()
        );
        var result = service.sendEscalationDetailed(new EscalationRequest(
                "Test", "test@example.com", "Hi", "Message", "contact-form"
        ));
        assertFalse(result.sent());
        assertEquals("none", result.provider());
    }
}

