package com.tharun.chatbot.service;

import com.tharun.chatbot.model.EscalationRequest;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Email-client-safe (table layout + inline CSS) HTML and plain-text templates
 * matching the obsidian + molten-orange aesthetic of Tharun Kumar's portfolio.
 */
public final class EmailTemplates {

    private static final DateTimeFormatter IST_FORMAT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a 'IST'").withZone(ZoneId.of("Asia/Kolkata"));

    private EmailTemplates() {}

    public static String escape(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value.trim());
    }

    private static String toHtmlParagraphs(String value) {
        if (value == null || value.isBlank()) return "";
        return escape(value).replace("\r\n", "\n").replace("\n", "<br/>");
    }

    private static String initials(String name) {
        if (name == null || name.isBlank()) return "V";
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) {
            return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        }
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }

    private static String urlEncode(String s) {
        return URLEncoder.encode(s == null ? "" : s, StandardCharsets.UTF_8).replace("+", "%20");
    }

    public static String buildOwnerPlainText(EscalationRequest req, String portfolioUrl) {
        String source = (req.sessionId() == null || req.sessionId().isBlank() || "contact-form".equals(req.sessionId()))
                ? "Portfolio Contact Form"
                : "MyAI Chatbot Escalation (" + req.sessionId() + ")";
        String subject = (req.subject() == null || req.subject().isBlank()) ? "Portfolio Inquiry" : req.subject().trim();
        return """
                NEW PORTFOLIO MESSAGE
                =====================

                Subject: %s
                From:    %s <%s>
                Source:  %s
                Time:    %s

                Message:
                %s

                Reply directly to this email to respond to %s.
                Portfolio: %s
                """.formatted(
                subject,
                req.name().trim(),
                req.email().trim(),
                source,
                IST_FORMAT.format(Instant.now()),
                req.message().trim(),
                req.name().trim(),
                portfolioUrl
        );
    }

    public static String buildOwnerNotificationHtml(EscalationRequest req, String portfolioUrl, String ownerName) {
        String rawName = req.name().trim();
        String rawEmail = req.email().trim();
        String rawSubject = (req.subject() == null || req.subject().isBlank()) ? "Portfolio Inquiry" : req.subject().trim();
        boolean fromChatbot = req.sessionId() != null && !req.sessionId().isBlank() && !"contact-form".equals(req.sessionId());
        String badgeLabel = fromChatbot ? "CHATBOT ESCALATION" : "NEW PORTFOLIO INQUIRY";
        String sourceLabel = fromChatbot ? "MyAI Chatbot" : "Contact Form";
        String timestamp = IST_FORMAT.format(Instant.now());
        String replyHref = "mailto:" + rawEmail + "?subject=" + urlEncode("Re: " + rawSubject);
        String avatarText = escape(initials(rawName));

        return """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <meta name="color-scheme" content="dark light" />
                  <title>%s</title>
                </head>
                <body style="margin:0;padding:0;background-color:#070709;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f4f4f5;-webkit-font-smoothing:antialiased;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#070709;padding:32px 14px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#111115;border:1px solid #26262c;border-radius:18px;overflow:hidden;">
                          <!-- Molten Orange Top Accent Bar -->
                          <tr>
                            <td style="height:4px;background-color:#ff4d24;background-image:linear-gradient(90deg,#ff6b3d 0%%,#ff4d24 55%%,#d93214 100%%);font-size:0;line-height:0;">&nbsp;</td>
                          </tr>

                          <!-- Brand Header -->
                          <tr>
                            <td style="padding:26px 28px 20px 28px;border-bottom:1px solid #202026;">
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td valign="middle">
                                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td align="center" valign="middle" width="40" height="40" style="width:40px;height:40px;border-radius:11px;background-color:#23130f;border:1px solid #ff4d24;color:#ff6b3d;font-weight:800;font-size:15px;letter-spacing:0.5px;">TK</td>
                                        <td style="padding-left:12px;">
                                          <div style="font-size:15px;font-weight:800;letter-spacing:1.4px;color:#ffffff;text-transform:uppercase;">%s</div>
                                          <div style="font-size:11px;color:#a1a1aa;margin-top:2px;letter-spacing:0.6px;">Portfolio Notification</div>
                                        </td>
                                      </tr>
                                    </table>
                                  </td>
                                  <td align="right" valign="middle">
                                    <span style="display:inline-block;padding:6px 11px;border-radius:999px;background-color:#23130f;border:1px solid #592618;color:#ff6b3d;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;white-space:nowrap;">%s</span>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>

                          <!-- Subject Headline -->
                          <tr>
                            <td style="padding:26px 28px 10px 28px;">
                              <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.6px;color:#71717a;font-weight:600;margin-bottom:8px;">Subject</div>
                              <h1 style="margin:0;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">%s</h1>
                            </td>
                          </tr>

                          <!-- Sender Info Card -->
                          <tr>
                            <td style="padding:14px 28px;">
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0b0b0e;border:1px solid #23232a;border-radius:14px;">
                                <tr>
                                  <td style="padding:16px 18px;">
                                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td width="46" valign="middle">
                                          <div style="width:42px;height:42px;border-radius:999px;background-color:#ff4d24;background-image:linear-gradient(135deg,#ff6b3d,#d93214);color:#ffffff;font-size:15px;font-weight:700;line-height:42px;text-align:center;">%s</div>
                                        </td>
                                        <td valign="middle" style="padding-left:12px;">
                                          <div style="font-size:15px;font-weight:700;color:#ffffff;">%s</div>
                                          <div style="font-size:13px;margin-top:2px;">
                                            <a href="mailto:%s" style="color:#ff6b3d;text-decoration:none;word-break:break-all;">%s</a>
                                          </div>
                                        </td>
                                      </tr>
                                    </table>
                                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;padding-top:12px;border-top:1px solid #1d1d24;">
                                      <tr>
                                        <td style="font-size:11px;color:#a1a1aa;">
                                          <strong style="color:#d4d4d8;">Source:</strong> %s
                                        </td>
                                        <td align="right" style="font-size:11px;color:#a1a1aa;">%s</td>
                                      </tr>
                                    </table>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>

                          <!-- Message Body Panel -->
                          <tr>
                            <td style="padding:6px 28px 22px 28px;">
                              <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.6px;color:#71717a;font-weight:600;margin-bottom:10px;">Message</div>
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#15151a;border:1px solid #26262e;border-left:4px solid #ff4d24;border-radius:10px;">
                                <tr>
                                  <td style="padding:18px 20px;font-size:15px;line-height:1.68;color:#f4f4f5;word-break:break-word;">%s</td>
                                </tr>
                              </table>
                            </td>
                          </tr>

                          <!-- Action Buttons -->
                          <tr>
                            <td style="padding:4px 28px 28px 28px;">
                              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td style="padding-right:10px;padding-bottom:8px;">
                                    <a href="%s" style="display:inline-block;padding:12px 22px;border-radius:10px;background-color:#ff4d24;background-image:linear-gradient(135deg,#ff6b3d,#d93214);color:#ffffff;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;text-decoration:none;">Reply to %s &rarr;</a>
                                  </td>
                                  <td style="padding-bottom:8px;">
                                    <a href="%s" style="display:inline-block;padding:12px 18px;border-radius:10px;background-color:#18181c;border:1px solid #303038;color:#e4e4e7;font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;text-decoration:none;">Open Portfolio</a>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>

                          <!-- Footer -->
                          <tr>
                            <td style="padding:18px 28px;background-color:#0b0b0e;border-top:1px solid #202026;">
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td style="font-size:11px;line-height:1.5;color:#71717a;">
                                    Sent automatically from your portfolio contact system &middot; Hit <strong style="color:#a1a1aa;">Reply</strong> to respond directly to <span style="color:#d4d4d8;">%s</span>.
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                escape(rawSubject),
                escape(ownerName),
                badgeLabel,
                escape(rawSubject),
                avatarText,
                escape(rawName),
                escape(rawEmail),
                escape(rawEmail),
                escape(sourceLabel),
                escape(timestamp),
                toHtmlParagraphs(req.message()),
                escape(replyHref),
                escape(rawName.split("\\s+")[0]),
                escape(portfolioUrl),
                escape(rawEmail)
        );
    }

    public static String buildVisitorAutoReplyPlainText(EscalationRequest req, String portfolioUrl, String ownerName) {
        String firstName = req.name().trim().split("\\s+")[0];
        String subject = (req.subject() == null || req.subject().isBlank()) ? "Portfolio Inquiry" : req.subject().trim();
        return """
                Hi %s,

                Thanks for reaching out through my portfolio! I've received your message and will get back to you shortly.

                Summary of your message:
                Subject: %s
                Message:
                %s

                Best regards,
                %s
                Java Backend & AI Engineer | B.Tech IT (VVIT, 2027)
                Portfolio: %s
                GitHub: https://github.com/GTK18062005
                LinkedIn: https://www.linkedin.com/in/tharun-kumar-gangavarapu
                """.formatted(firstName, subject, req.message().trim(), ownerName, portfolioUrl);
    }

    public static String buildVisitorAutoReplyHtml(EscalationRequest req, String portfolioUrl, String ownerName) {
        String firstName = escape(req.name().trim().split("\\s+")[0]);
        String rawSubject = (req.subject() == null || req.subject().isBlank()) ? "Portfolio Inquiry" : req.subject().trim();
        return """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <meta name="color-scheme" content="dark light" />
                  <title>Message Received — %s</title>
                </head>
                <body style="margin:0;padding:0;background-color:#070709;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f4f4f5;">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#070709;padding:32px 14px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background-color:#111115;border:1px solid #26262c;border-radius:18px;overflow:hidden;">
                          <tr>
                            <td style="height:4px;background-color:#ff4d24;background-image:linear-gradient(90deg,#ff6b3d 0%%,#ff4d24 55%%,#d93214 100%%);font-size:0;line-height:0;">&nbsp;</td>
                          </tr>
                          <tr>
                            <td style="padding:26px 28px 18px 28px;border-bottom:1px solid #202026;">
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td>
                                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td align="center" valign="middle" width="40" height="40" style="width:40px;height:40px;border-radius:11px;background-color:#23130f;border:1px solid #ff4d24;color:#ff6b3d;font-weight:800;font-size:15px;">TK</td>
                                        <td style="padding-left:12px;">
                                          <div style="font-size:15px;font-weight:800;letter-spacing:1.3px;color:#ffffff;text-transform:uppercase;">%s</div>
                                          <div style="font-size:11px;color:#a1a1aa;margin-top:2px;">Java Backend &amp; AI Engineer</div>
                                        </td>
                                      </tr>
                                    </table>
                                  </td>
                                  <td align="right" valign="middle">
                                    <span style="display:inline-block;padding:6px 11px;border-radius:999px;background-color:#0d231a;border:1px solid #1e5f44;color:#34d399;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">RECEIVED</span>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:26px 28px 16px 28px;">
                              <h1 style="margin:0 0 10px 0;font-size:22px;color:#ffffff;font-weight:700;">Thanks for reaching out, %s!</h1>
                              <p style="margin:0;font-size:14.5px;line-height:1.65;color:#d4d4d8;">
                                Your message has been safely delivered to my inbox. I typically respond within 24 hours — looking forward to connecting!
                              </p>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:8px 28px 22px 28px;">
                              <div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1.5px;color:#71717a;font-weight:600;margin-bottom:8px;">Your Message Copy</div>
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0b0b0e;border:1px solid #23232a;border-left:3px solid #ff4d24;border-radius:10px;">
                                <tr>
                                  <td style="padding:15px 18px;">
                                    <div style="font-size:12px;font-weight:700;color:#ff6b3d;margin-bottom:6px;">%s</div>
                                    <div style="font-size:13.5px;line-height:1.6;color:#d4d4d8;word-break:break-word;">%s</div>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:4px 28px 26px 28px;">
                              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td style="padding-right:8px;padding-bottom:6px;">
                                    <a href="%s" style="display:inline-block;padding:10px 18px;border-radius:9px;background-color:#ff4d24;background-image:linear-gradient(135deg,#ff6b3d,#d93214);color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.7px;text-transform:uppercase;text-decoration:none;">Visit Portfolio</a>
                                  </td>
                                  <td style="padding-right:8px;padding-bottom:6px;">
                                    <a href="https://github.com/GTK18062005" style="display:inline-block;padding:10px 15px;border-radius:9px;background-color:#18181c;border:1px solid #303038;color:#e4e4e7;font-size:11px;font-weight:600;text-decoration:none;">GitHub</a>
                                  </td>
                                  <td style="padding-bottom:6px;">
                                    <a href="https://www.linkedin.com/in/tharun-kumar-gangavarapu" style="display:inline-block;padding:10px 15px;border-radius:9px;background-color:#18181c;border:1px solid #303038;color:#e4e4e7;font-size:11px;font-weight:600;text-decoration:none;">LinkedIn</a>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:16px 28px;background-color:#0b0b0e;border-top:1px solid #202026;font-size:11px;line-height:1.5;color:#71717a;">
                              <strong style="color:#a1a1aa;">%s</strong> &middot; B.Tech IT, VVIT (2027) &middot; Open to Java Backend, Full-Stack &amp; SDE roles.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                escape(ownerName),
                escape(ownerName),
                firstName,
                escape(rawSubject),
                toHtmlParagraphs(req.message()),
                escape(portfolioUrl),
                escape(ownerName)
        );
    }
}

