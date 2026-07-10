CREATE TABLE phone_otp_verifications (
    id           BIGSERIAL    PRIMARY KEY,
    user_id      VARCHAR(36)  NOT NULL,
    phone_number VARCHAR(20)  NOT NULL,
    code_hash    VARCHAR(64)  NOT NULL,          -- SHA-256 hex digest, never plaintext
    expires_at   TIMESTAMP    NOT NULL,
    attempts     INT          NOT NULL DEFAULT 0,
    used         BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE INDEX idx_otp_user_id    ON phone_otp_verifications(user_id);
CREATE INDEX idx_otp_expires_at ON phone_otp_verifications(expires_at) WHERE used = FALSE;
