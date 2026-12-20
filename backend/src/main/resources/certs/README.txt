Place the official UIDAI Offline e-KYC public X.509 certificate (.cer or .pem) downloaded from UIDAI in this directory,
and set the environment variable UIDAI_CERT_PATH (for example: classpath:certs/uidai_offline_publickey.cer) in application.properties.

Never commit private keys or user Aadhaar XML/ZIP files here.
Without a configured trusted UIDAI certificate, Offline e-KYC submissions remain in PENDING status and are never auto-verified.
