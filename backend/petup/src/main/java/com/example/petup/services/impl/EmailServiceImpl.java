package com.example.petup.services.impl;

import com.example.petup.exceptions.BadRequestException;
import com.example.petup.services.EmailService;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.mail.from-name:Danang PetUp}")
    private String fromName;

    @Override
    public void sendPasswordResetOtp(String toEmail, String hoTen, String otpCode, int expireMinutes) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailUsername == null || mailUsername.isBlank()
                || mailPassword == null || mailPassword.isBlank()) {
            log.error("Chua cau hinh SMTP email (spring.mail.username / spring.mail.password) de gui OTP cho {}", toEmail);
            throw new BadRequestException(
                    "Hệ thống chưa cấu hình mật khẩu ứng dụng email (SMTP). Vui lòng điền Gmail App Password vào spring.mail.password trong application.properties rồi khởi động lại Backend.");
        }

        String displayName = (hoTen != null && !hoTen.isBlank()) ? escapeHtml(hoTen.trim()) : "bạn";
        String safeFromName = (fromName != null && !fromName.isBlank()) ? fromName.trim() : "Danang PetUp";

        String html = """
                <div style="font-family: Arial, Helvetica, sans-serif; background-color: #f4f9fb; padding: 28px 16px; color: #0f172a;">
                  <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
                    <div style="background: #0d9488; padding: 22px 24px; text-align: center;">
                      <h1 style="margin: 0; color: #ffffff; font-size: 20px; letter-spacing: 0.3px;">Danang PetUp</h1>
                      <p style="margin: 6px 0 0; color: #ccfbf1; font-size: 13px;">Hệ thống Cứu trợ &amp; Nhận nuôi Thú cưng</p>
                    </div>
                    <div style="padding: 28px 24px;">
                      <p style="margin: 0 0 12px; font-size: 15px;">Xin chào <strong>%s</strong>,</p>
                      <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #334155;">
                        Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản Danang PetUp của bạn.
                        Vui lòng sử dụng mã xác nhận bên dưới để hoàn tất đặt lại mật khẩu:
                      </p>
                      <div style="background: #f0fdfa; border: 1px dashed #14b8a6; border-radius: 10px; padding: 18px; text-align: center; margin: 20px 0;">
                        <div style="font-size: 12px; color: #0f766e; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">Mã xác nhận OTP</div>
                        <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #082b49; font-family: 'Courier New', monospace;">%s</div>
                      </div>
                      <p style="margin: 0 0 10px; font-size: 13px; color: #475569; line-height: 1.6;">
                        • Mã xác nhận có hiệu lực trong <strong>%d phút</strong>.<br/>
                        • Tuyệt đối không chia sẻ mã này cho bất kỳ ai.<br/>
                        • Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
                      </p>
                    </div>
                    <div style="background: #f8fafc; padding: 16px 24px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b;">
                      Danang PetUp · 48 Cao Thắng, Hải Châu, Đà Nẵng<br/>
                      Hotline: 07630137553 · Email: nguyenvanhai.pg1610@gmail.com
                    </div>
                  </div>
                </div>
                """.formatted(displayName, otpCode, expireMinutes);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(mailUsername.trim(), safeFromName);
            helper.setTo(toEmail.trim());
            helper.setSubject("[Danang PetUp] Mã xác nhận đặt lại mật khẩu");
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Da gui ma OTP dat lai mat khau toi email {}", toEmail);
        } catch (MailException | MessagingException | UnsupportedEncodingException ex) {
            log.error("Loi gui email OTP toi {}: {}", toEmail, ex.getMessage(), ex);
            throw new BadRequestException(
                    "Không thể gửi email xác nhận. Vui lòng kiểm tra cấu hình SMTP Gmail App Password và thử lại sau.");
        }
    }

    private String escapeHtml(String input) {
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
