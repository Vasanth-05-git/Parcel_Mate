package com.example.backend.service;

import com.example.backend.model.IdentityVerification;
import com.example.backend.model.User;
import com.example.backend.model.VerificationStatus;
import com.example.backend.repository.IdentityVerificationRepository;
import com.example.backend.repository.UserRepository;
import net.lingala.zip4j.ZipFile;
import net.lingala.zip4j.model.FileHeader;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.crypto.dsig.XMLSignature;
import javax.xml.crypto.dsig.XMLSignatureFactory;
import javax.xml.crypto.dsig.dom.DOMValidateContext;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.util.*;

@Service
public class AadhaarEkycService {

    private static final long MAX_ZIP_BYTES = 2L * 1024 * 1024; // 2 MB
    private static final long MAX_XML_UNCOMPRESSED_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final long MAX_ALT_ID_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final int MAX_ATTEMPTS_PER_HOUR = 5;
    private static final long RATE_LIMIT_WINDOW_MS = 60L * 60 * 1000;
    private static final String CONSENT_VERSION = "v1.0";

    private static final Set<String> ALLOWED_ALT_ID_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".pdf");
    private static final Set<String> ALLOWED_ALT_ID_TYPES = Set.of("PASSPORT", "DRIVING_LICENSE", "VOTER_ID", "PAN_CARD");

    private final IdentityVerificationRepository verificationRepository;
    private final UserRepository userRepository;
    private final ResourceLoader resourceLoader;

    @Value("${aadhaar.uidai.cert-path:}")
    private String uidaiCertPath;

    public AadhaarEkycService(IdentityVerificationRepository verificationRepository,
            UserRepository userRepository,
            ResourceLoader resourceLoader) {
        this.verificationRepository = verificationRepository;
        this.userRepository = userRepository;
        this.resourceLoader = resourceLoader;
    }

    public IdentityVerification getOrInitVerification(User user) {
        return verificationRepository.findFirstByUserId(user.getId())
                .orElseGet(() -> {
                    IdentityVerification v = new IdentityVerification();
                    v.setUserId(user.getId());
                    v.setStatus(VerificationStatus.NOT_VERIFIED);
                    return v;
                });
    }

    public IdentityVerification verifyAadhaarOfflineEkyc(User user, MultipartFile file, String shareCode, boolean consent) {
        if (!consent) {
            throw new IllegalArgumentException("You must accept the verification consent before proceeding.");
        }
        if (shareCode == null || !shareCode.trim().matches("\\d{4}")) {
            throw new IllegalArgumentException("Share Code must be a valid 4-digit numeric code.");
        }
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please upload your Aadhaar Offline e-KYC ZIP file.");
        }
        if (file.getSize() > MAX_ZIP_BYTES) {
            throw new IllegalArgumentException("ZIP file size must not exceed 2 MB.");
        }
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        if (!originalName.endsWith(".zip")) {
            throw new IllegalArgumentException("Only .zip files downloaded from the official UIDAI portal are allowed.");
        }

        IdentityVerification record = getOrInitVerification(user);
        enforceRateLimit(record);

        record.setMethod("AADHAAR_OFFLINE_EKYC");
        record.setConsentAccepted(true);
        record.setConsentAcceptedAt(new Date());
        record.setConsentVersion(CONSENT_VERSION);
        record.setUpdatedAt(new Date());

        Path tempZip = null;
        try {
            // 1. Write uploaded ZIP to isolated temporary file (always deleted in finally)
            tempZip = Files.createTempFile("ekyc_", ".zip");
            file.transferTo(tempZip.toFile());

            // 2. Safely inspect & extract XML using zip4j with Share Code password
            byte[] xmlBytes = extractSingleXmlSecurely(tempZip, shareCode.trim().toCharArray());

            // 3. Parse XML securely (XXE-protected)
            Document doc = parseXmlSecurely(xmlBytes);

            // 4. Load pinned trusted UIDAI public certificate
            X509Certificate trustedCert = loadTrustedUidaiCertificate();
            if (trustedCert == null) {
                // Do NOT fake verification if trusted UIDAI certificate is not configured
                record.setStatus(VerificationStatus.PENDING);
                record.setFailureReason(
                        "Trusted UIDAI public certificate is not configured on the server yet. Verification is PENDING.");
                syncUserStatus(user, VerificationStatus.PENDING);
                return verificationRepository.save(record);
            }

            // 5. Validate XML digital signature against trusted UIDAI public key
            boolean signatureValid = validateXmlSignature(doc, trustedCert);
            if (!signatureValid) {
                return markRejected(user, record, "Digital signature verification failed. Document may be invalid or tampered.");
            }

            // 6. Extract minimum required identity attributes from <OfflinePaperlessKyc> / <Poi>
            Element root = doc.getDocumentElement();
            if (root == null || !"OfflinePaperlessKyc".equals(root.getTagName())) {
                return markRejected(user, record, "Invalid Aadhaar Offline e-KYC XML structure.");
            }

            String referenceId = root.getAttribute("referenceId");
            if (referenceId == null || referenceId.isBlank()) {
                return markRejected(user, record, "Missing reference ID in Aadhaar Offline e-KYC document.");
            }

            NodeList poiNodes = root.getElementsByTagName("Poi");
            if (poiNodes.getLength() == 0) {
                return markRejected(user, record, "Missing identity details (Poi) in Aadhaar document.");
            }
            Element poi = (Element) poiNodes.item(0);
            String xmlName = poi.getAttribute("name");
            String xmlGender = poi.getAttribute("gender");
            String xmlEmailHash = poi.getAttribute("e");

            // 7. Replay / duplicate-account prevention using SHA-256 hash of reference ID
            String refHash = sha256Hex(referenceId);
            Optional<IdentityVerification> existing = verificationRepository.findFirstByReferenceIdHash(refHash);
            if (existing.isPresent() && !existing.get().getUserId().equals(user.getId())) {
                return markRejected(user, record, "This Aadhaar identity is already linked to another ParcelMate account.");
            }

            // Store only masked last 4 digits (never full Aadhaar number)
            String digitsOnly = referenceId.replaceAll("\\D", "");
            String last4 = digitsOnly.length() >= 4 ? digitsOnly.substring(digitsOnly.length() - 4) : "****";
            record.setMaskedAadhaar("XXXX-XXXX-" + last4);
            record.setReferenceIdHash(refHash);

            // 8. Ownership checks against registered ParcelMate user details
            if (!namesMatch(user.getName(), user.getFirstName(), user.getLastName(), xmlName)) {
                return markRejected(user, record,
                        "The name in the Aadhaar document does not match your registered ParcelMate name.");
            }
            if (user.getGender() != null && !user.getGender().isBlank()
                    && !gendersMatch(user.getGender(), xmlGender)) {
                return markRejected(user, record,
                        "The gender in the Aadhaar document does not match your Profile gender.");
            }
            if (xmlEmailHash != null && !xmlEmailHash.isBlank() && user.getEmail() != null) {
                boolean emailHashMatch = verifyUidaiContactHash(user.getEmail().trim().toLowerCase(),
                        shareCode.trim(), referenceId, xmlEmailHash);
                if (!emailHashMatch) {
                    return markRejected(user, record,
                            "The registered email address does not match the hashed email in your Aadhaar e-KYC file.");
                }
            }

            // All cryptographic & ownership checks passed
            record.setStatus(VerificationStatus.VERIFIED);
            record.setVerifiedAt(new Date());
            record.setFailureReason(null);
            syncUserStatus(user, VerificationStatus.VERIFIED);
            return verificationRepository.save(record);

        } catch (IllegalArgumentException e) {
            record.setStatus(VerificationStatus.REJECTED);
            record.setFailureReason(e.getMessage());
            syncUserStatus(user, VerificationStatus.REJECTED);
            return verificationRepository.save(record);
        } catch (Exception e) {
            // Do not expose internal XML/ZIP/crypto details or sensitive data in error messages
            record.setStatus(VerificationStatus.REJECTED);
            record.setFailureReason("Verification failed: invalid ZIP archive, incorrect Share Code, or corrupted XML document.");
            syncUserStatus(user, VerificationStatus.REJECTED);
            return verificationRepository.save(record);
        } finally {
            if (tempZip != null) {
                try {
                    Files.deleteIfExists(tempZip);
                } catch (Exception ignored) {
                }
            }
        }
    }

    public IdentityVerification submitAlternativeGovtId(User user, MultipartFile file, String idType, boolean consent) {
        if (!consent) {
            throw new IllegalArgumentException("You must accept the verification consent before proceeding.");
        }
        String normalizedType = idType != null ? idType.trim().toUpperCase() : "";
        if (!ALLOWED_ALT_ID_TYPES.contains(normalizedType)) {
            throw new IllegalArgumentException("Please select a valid government ID type (Passport, Driving License, Voter ID, or PAN Card).");
        }
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please upload a government-issued ID document.");
        }
        if (file.getSize() > MAX_ALT_ID_BYTES) {
            throw new IllegalArgumentException("File size must not exceed 5 MB.");
        }
        String fileName = file.getOriginalFilename() != null ? file.getOriginalFilename().trim() : "";
        String lower = fileName.toLowerCase();
        boolean validExt = ALLOWED_ALT_ID_EXTENSIONS.stream().anyMatch(lower::endsWith);
        if (!validExt) {
            throw new IllegalArgumentException("Only JPG, PNG, or PDF files are allowed.");
        }

        IdentityVerification record = getOrInitVerification(user);
        enforceRateLimit(record);

        // Alternative ID uploads require manual review — never auto-verified
        record.setMethod("ALT_GOVT_ID");
        record.setAltIdType(normalizedType);
        record.setAltIdFileName(fileName.replaceAll("[^a-zA-Z0-9._-]", "_"));
        record.setStatus(VerificationStatus.PENDING);
        record.setConsentAccepted(true);
        record.setConsentAcceptedAt(new Date());
        record.setConsentVersion(CONSENT_VERSION);
        record.setUpdatedAt(new Date());
        record.setFailureReason("Your alternative government ID has been submitted and is pending manual verification.");

        syncUserStatus(user, VerificationStatus.PENDING);
        return verificationRepository.save(record);
    }

    private void enforceRateLimit(IdentityVerification record) {
        Date now = new Date();
        if (record.getWindowStartAt() == null
                || (now.getTime() - record.getWindowStartAt().getTime()) > RATE_LIMIT_WINDOW_MS) {
            record.setWindowStartAt(now);
            record.setAttemptCount(1);
        } else if (record.getAttemptCount() >= MAX_ATTEMPTS_PER_HOUR) {
            throw new IllegalStateException("Too many verification attempts. Please wait an hour and try again.");
        } else {
            record.setAttemptCount(record.getAttemptCount() + 1);
        }
    }

    private byte[] extractSingleXmlSecurely(Path tempZip, char[] password) throws Exception {
        try (ZipFile zipFile = new ZipFile(tempZip.toFile(), password)) {
            List<FileHeader> headers = zipFile.getFileHeaders();
            if (headers == null || headers.isEmpty()) {
                throw new IllegalArgumentException("The uploaded ZIP file is empty.");
            }
            if (headers.size() != 1) {
                throw new IllegalArgumentException("The Aadhaar Offline e-KYC ZIP must contain exactly one XML file.");
            }
            FileHeader header = headers.get(0);
            String entryName = header.getFileName() != null ? header.getFileName() : "";

            // Prevent zip-slip path traversal
            if (entryName.contains("..") || entryName.contains("/") || entryName.contains("\\")) {
                throw new IllegalArgumentException("Invalid file path inside ZIP archive.");
            }
            if (!entryName.toLowerCase().endsWith(".xml")) {
                throw new IllegalArgumentException("The ZIP archive must contain an .xml file.");
            }
            if (header.getUncompressedSize() > MAX_XML_UNCOMPRESSED_BYTES) {
                throw new IllegalArgumentException("Extracted XML file exceeds the maximum allowed size.");
            }

            try (InputStream is = zipFile.getInputStream(header)) {
                byte[] buffer = is.readNBytes((int) MAX_XML_UNCOMPRESSED_BYTES + 1);
                if (buffer.length > MAX_XML_UNCOMPRESSED_BYTES) {
                    throw new IllegalArgumentException("Extracted XML file exceeds the maximum allowed size.");
                }
                return buffer;
            }
        }
    }

    private Document parseXmlSecurely(byte[] xmlBytes) throws Exception {
        DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
        dbf.setNamespaceAware(true);
        dbf.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        dbf.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        dbf.setFeature("http://xml.org/sax/features/external-general-entities", false);
        dbf.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        dbf.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
        dbf.setXIncludeAware(false);
        dbf.setExpandEntityReferences(false);
        return dbf.newDocumentBuilder().parse(new ByteArrayInputStream(xmlBytes));
    }

    private X509Certificate loadTrustedUidaiCertificate() {
        if (uidaiCertPath == null || uidaiCertPath.isBlank()) {
            return null;
        }
        try {
            Resource resource = resourceLoader.getResource(uidaiCertPath.trim());
            if (!resource.exists()) {
                return null;
            }
            try (InputStream is = resource.getInputStream()) {
                CertificateFactory cf = CertificateFactory.getInstance("X.509");
                return (X509Certificate) cf.generateCertificate(is);
            }
        } catch (Exception e) {
            System.err.println("[AADHAAR EKYC] Failed to load configured UIDAI certificate.");
            return null;
        }
    }

    private boolean validateXmlSignature(Document doc, X509Certificate trustedCert) {
        try {
            NodeList sigNodes = doc.getElementsByTagNameNS(XMLSignature.XMLNS, "Signature");
            if (sigNodes.getLength() == 0) {
                System.err.println("[AADHAAR EKYC] No <Signature> element found in XML.");
                return false;
            }
            PublicKey trustedPublicKey = trustedCert.getPublicKey();
            DOMValidateContext valContext = new DOMValidateContext(trustedPublicKey, sigNodes.item(0));
            // UIDAI Offline e-KYC XML files use rsa-sha1/sha1, which Java 17's secureValidation blocks.
            // We disable secureValidation solely for this check and explicitly allow-list safe algorithms & same-document refs below.
            valContext.setProperty("org.jcp.xml.dsig.secureValidation", Boolean.FALSE);
            XMLSignatureFactory factory = XMLSignatureFactory.getInstance("DOM");
            XMLSignature signature = factory.unmarshalXMLSignature(valContext);

            // Explicit allow-list for signature & digest algorithms (UIDAI uses rsa-sha1/sha1 or rsa-sha256/sha256)
            String sigAlg = signature.getSignedInfo().getSignatureMethod().getAlgorithm();
            Set<String> allowedSigAlgs = Set.of(
                    "http://www.w3.org/2000/09/xmldsig#rsa-sha1",
                    "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256");
            Set<String> allowedDigestAlgs = Set.of(
                    "http://www.w3.org/2000/09/xmldsig#sha1",
                    "http://www.w3.org/2001/04/xmlenc#sha256");

            if (!allowedSigAlgs.contains(sigAlg)) {
                System.err.println("[AADHAAR EKYC] Disallowed SignatureMethod: " + sigAlg);
                return false;
            }
            for (Object obj : signature.getSignedInfo().getReferences()) {
                javax.xml.crypto.dsig.Reference ref = (javax.xml.crypto.dsig.Reference) obj;
                String uri = ref.getURI();
                if (uri != null && !uri.isEmpty() && !uri.startsWith("#")) {
                    System.err.println("[AADHAAR EKYC] Disallowed external Reference URI");
                    return false;
                }
                if (!allowedDigestAlgs.contains(ref.getDigestMethod().getAlgorithm())) {
                    System.err.println("[AADHAAR EKYC] Disallowed DigestMethod: " + ref.getDigestMethod().getAlgorithm());
                    return false;
                }
            }

            // Safe diagnostic info (no personal data, no XML content)
            System.out.println("[AADHAAR EKYC] SignatureMethod: " + sigAlg);
            System.out.println("[AADHAAR EKYC] Trusted Cert Serial: " + trustedCert.getSerialNumber().toString(16).toUpperCase());

            // Check embedded X509Certificate serial (if present) to detect certificate rotation mismatch
            NodeList x509Nodes = doc.getElementsByTagNameNS(XMLSignature.XMLNS, "X509Certificate");
            if (x509Nodes.getLength() > 0) {
                try {
                    String b64 = x509Nodes.item(0).getTextContent().replaceAll("\\s+", "");
                    byte[] certBytes = Base64.getDecoder().decode(b64);
                    X509Certificate embedded = (X509Certificate) CertificateFactory.getInstance("X.509")
                            .generateCertificate(new ByteArrayInputStream(certBytes));
                    System.out.println("[AADHAAR EKYC] XML Embedded Cert Serial: " + embedded.getSerialNumber().toString(16).toUpperCase()
                            + " (Valid: " + embedded.getNotBefore() + " to " + embedded.getNotAfter() + ")");
                } catch (Exception ignored) {
                }
            }

            boolean isValid = signature.validate(valContext);
            if (!isValid) {
                boolean sv = signature.getSignatureValue().validate(valContext);
                System.err.println("[AADHAAR EKYC] Signature validation failed. SignatureValue valid=" + sv);
                for (Object obj : signature.getSignedInfo().getReferences()) {
                    javax.xml.crypto.dsig.Reference ref = (javax.xml.crypto.dsig.Reference) obj;
                    System.err.println("[AADHAAR EKYC] Ref digestAlg=" + ref.getDigestMethod().getAlgorithm()
                            + ", refValid=" + ref.validate(valContext));
                }
            }
            return isValid;
        } catch (Exception e) {
            System.err.println("[AADHAAR EKYC] Signature validation exception: " + e.getMessage());
            return false;
        }
    }

    private boolean namesMatch(String fullName, String firstName, String lastName, String xmlName) {
        if (xmlName == null || xmlName.isBlank()) return false;
        String registered = (fullName != null && !fullName.isBlank())
                ? fullName
                : ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
        if (registered.isBlank()) return false;

        Set<String> regTokens = tokenizeName(registered);
        Set<String> xmlTokens = tokenizeName(xmlName);
        if (regTokens.isEmpty() || xmlTokens.isEmpty()) return false;

        // Require all registered tokens to be present or substantial overlap
        int matches = 0;
        for (String t : regTokens) {
            if (xmlTokens.contains(t)) matches++;
        }
        return matches == regTokens.size() || (matches >= 1 && (double) matches / Math.min(regTokens.size(), xmlTokens.size()) >= 0.6);
    }

    private Set<String> tokenizeName(String name) {
        String[] parts = name.toLowerCase().replaceAll("[^a-z0-9\\s]", " ").trim().split("\\s+");
        Set<String> tokens = new HashSet<>();
        for (String p : parts) {
            if (!p.isBlank()) tokens.add(p);
        }
        return tokens;
    }

    private boolean gendersMatch(String profileGender, String xmlGender) {
        if (xmlGender == null || xmlGender.isBlank()) return true;
        String p = profileGender.trim().toUpperCase();
        String x = xmlGender.trim().toUpperCase();
        if (p.startsWith("M") && x.startsWith("M")) return true;
        if (p.startsWith("F") && x.startsWith("F")) return true;
        return false;
    }

    /**
     * UIDAI Offline e-KYC contact hash: SHA-256(value + shareCode), iterated n times
     * where n = last digit of referenceId (if 0, iterated 1 time).
     */
    private boolean verifyUidaiContactHash(String value, String shareCode, String referenceId, String expectedHex) {
        try {
            char lastChar = referenceId.charAt(referenceId.length() - 1);
            int iterations = Character.isDigit(lastChar) ? Character.getNumericValue(lastChar) : 1;
            if (iterations == 0) iterations = 1;

            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = (value + shareCode).getBytes(StandardCharsets.UTF_8);
            for (int i = 0; i < iterations; i++) {
                hash = md.digest(hash);
            }
            String actualHex = bytesToHex(hash);
            return actualHex.equalsIgnoreCase(expectedHex.trim());
        } catch (Exception e) {
            return false;
        }
    }

    private String sha256Hex(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        return bytesToHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
    }

    private String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private IdentityVerification markRejected(User user, IdentityVerification record, String reason) {
        record.setStatus(VerificationStatus.REJECTED);
        record.setFailureReason(reason);
        record.setVerifiedAt(null);
        syncUserStatus(user, VerificationStatus.REJECTED);
        return verificationRepository.save(record);
    }

    private void syncUserStatus(User user, VerificationStatus status) {
        user.setVerificationStatus(status);
        user.setIdVerified(status == VerificationStatus.VERIFIED);
        userRepository.save(user);
    }

    public Map<String, Object> toSafeResponse(IdentityVerification record) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("status", record.getStatus() != null ? record.getStatus().name() : VerificationStatus.NOT_VERIFIED.name());
        map.put("method", record.getMethod());
        map.put("maskedAadhaar", record.getMaskedAadhaar());
        map.put("altIdType", record.getAltIdType());
        map.put("altIdFileName", record.getAltIdFileName());
        map.put("consentAccepted", record.isConsentAccepted());
        map.put("verifiedAt", record.getVerifiedAt());
        map.put("updatedAt", record.getUpdatedAt());
        map.put("failureReason", record.getFailureReason());
        return map;
    }
}
