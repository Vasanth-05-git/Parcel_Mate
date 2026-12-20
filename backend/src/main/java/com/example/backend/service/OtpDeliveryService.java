package com.example.backend.service;

import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class OtpDeliveryService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    public OtpDeliveryService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public boolean sendEmailOtp(String toEmail, String otp) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null || mailUsername == null || mailUsername.isBlank()) {
            System.out.println("[EMAIL OTP - SMTP not configured] To " + toEmail + ": " + otp);
            return false;
        }
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setFrom(new InternetAddress(mailUsername, "ParcelMate"));
            helper.setTo(toEmail);
            helper.setSubject("ParcelMate - Email Verification OTP");

            String plainText = "ParcelMate\n"
                    + "Verify Your Email Address\n\n"
                    + "Your email verification OTP is: " + otp + "\n"
                    + "This code expires in 10 minutes.\n\n"
                    + "If you did not request this code, please ignore this email.";

            String htmlBody = """
                    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
                        <h1 style="margin: 0 0 6px 0; font-size: 26px; color: #ffffff; letter-spacing: 0.5px;">ParcelMate</h1>
                        <p style="margin: 0 0 20px 0; font-size: 15px; color: #94a3b8;">Verify Your Email Address</p>
                        <p style="margin: 0 0 14px 0; font-size: 14px; color: #e2e8f0; line-height: 1.5;">
                            Use the one-time verification code below to complete your ParcelMate registration:
                        </p>
                        <div style="background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 16px; text-align: center; margin: 20px 0;">
                            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #60a5fa;">""" + otp + """
                            </span>
                        </div>
                        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                            This OTP expires in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.
                        </p>
                    </div>
                    """;

            helper.setText(plainText, htmlBody);
            mailSender.send(mimeMessage);
            System.out.println("[EMAIL OTP SENT] To " + toEmail);
            return true;
        } catch (Exception e) {
            System.err.println("[EMAIL OTP ERROR] Failed to send email to " + toEmail + ": " + e.getMessage());
            return false;
        }
    }
}
