/*
 * Copyright (C) 2025 Muhammad Lukman Nasaruddin <lukman.nasaruddin@gmail.com>
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at 
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software 
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and 
 * limitations under the License.
 */

package my.unifi.eset.keycloak.piidataencryption.utils;

import java.nio.charset.StandardCharsets;
import java.security.InvalidAlgorithmParameterException;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.BadPaddingException;
import javax.crypto.Cipher;
import javax.crypto.IllegalBlockSizeException;
import javax.crypto.Mac;
import javax.crypto.NoSuchPaddingException;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.apache.commons.lang3.ArrayUtils;
import org.jboss.logging.Logger;
import org.keycloak.quarkus.runtime.configuration.Configuration;
import org.slf4j.LoggerFactory;

/**
 * Provides encryption functionalities.
 *
 * @author MLukman (https://github.com/MLukman)
 */
public final class EncryptionUtils {

    /**
     * Encryption algorithm to use.
     * AES/GCM/NoPadding provides authenticated encryption (confidentiality +
     * integrity), replacing AES/CBC/PKCS5Padding which had no integrity check.
     */
    static final String ALGORITHM = "AES/GCM/NoPadding";

    /** GCM standard IV size in bytes. */
    private static final int GCM_IV_LENGTH = 12;

    /** GCM authentication tag length in bits. */
    private static final int GCM_TAG_LENGTH = 128;

    /**
     * String to prefixed to encrypted value before it is stored in db to
     * prevent double encryption. MUST NOT BE AN EMPTY STRING.
     */
    static final String CIPHERTEXT_PREFIX = "$$$";
    private static final org.slf4j.Logger log = LoggerFactory.getLogger(EncryptionUtils.class);

    static SecretKeySpec key = null;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    /**
     * Encrypts the passed String value.
     *
     * @param value String to encrypt
     * @return The encrypted value
     */
    public static String encryptValue(String value) {
        // Throw instead of silently returning plaintext — a failed encryption
        // must never result in PII being stored unencrypted in the database.
        if (value == null || isEncryptedValue(value)) {
            return value;
        }
        try {
            byte[] iv = new byte[GCM_IV_LENGTH];
            SECURE_RANDOM.nextBytes(iv);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, getEncryptionKey(), new GCMParameterSpec(GCM_TAG_LENGTH, iv));
            byte[] cipherText = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return CIPHERTEXT_PREFIX + Base64.getEncoder().encodeToString(ArrayUtils.addAll(iv, cipherText));
        } catch (NoSuchAlgorithmException
                | BadPaddingException
                | IllegalBlockSizeException
                | NoSuchPaddingException
                | InvalidKeyException
                | InvalidAlgorithmParameterException ex) {
            throw new IllegalStateException("Failed to encrypt PII value", ex);
        }
    }

    /**
     * Decrypts the passed value.
     *
     * @param value String to decrypt
     * @return The decrypted value
     */
    public static String decryptValue(String value) {
        try {
            if (!isEncryptedValue(value)) {
                return value;
            }
            byte[] cipherTextWithIv = Base64.getDecoder().decode(value.substring(CIPHERTEXT_PREFIX.length()));
            byte[] iv = ArrayUtils.subarray(cipherTextWithIv, 0, GCM_IV_LENGTH);
            byte[] cipherText = ArrayUtils.subarray(cipherTextWithIv, GCM_IV_LENGTH, cipherTextWithIv.length);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, getEncryptionKey(), new GCMParameterSpec(GCM_TAG_LENGTH, iv));
            byte[] plainText = cipher.doFinal(cipherText);
            return new String(plainText, StandardCharsets.UTF_8);
        } catch (NoSuchAlgorithmException
                | NoSuchPaddingException
                | InvalidKeyException
                | InvalidAlgorithmParameterException
                | IllegalBlockSizeException
                | BadPaddingException
                | IllegalArgumentException ex) {
            log.error("Failed to decrypt PII value. Returning the original value. This may indicate a configuration issue with the encryption key or data corruption.", ex);
            return value;
        }
    }

    /**
     * Checks if the passed value is encrypted.
     *
     * @param value String to check whether encrypted or not
     * @return true if encrypted value, false otherwise.
     */
    public static boolean isEncryptedValue(String value) {
        return value != null && value.startsWith(CIPHERTEXT_PREFIX);
    }

    /**
     * Gets encryption key from KC_PII_ENCKEY environment variable, or generate
     * one from the JDBC URL of the database.
     *
     * @return SecretKey
     * @throws NoSuchAlgorithmException
     */
    static synchronized SecretKey getEncryptionKey() throws NoSuchAlgorithmException, InvalidKeyException {
        if (key != null) {
            return key;
        }
        String rawkey = System.getenv("KC_PII_ENCKEY");
        final byte[] keyBytes;
        if (rawkey == null || rawkey.isBlank()) {
            String dbUrl = Configuration.getKcConfigValue("db-url").getRawValue();
            if (dbUrl == null || dbUrl.isBlank()) {
                throw new IllegalArgumentException("Unable to generate encryption key from JDBC URL of the database. Please explicitly set the encryption key using KC_PII_ENCKEY environment variable.");
            }
            // Derive a 32-byte AES-256 key using HKDF (RFC 5869) with HmacSHA256.
            // HKDF is purpose-built for key derivation and does not have the
            // collision weaknesses of the previous MD5-based approach.
            // WARNING: changing this derivation invalidates all previously encrypted data.
            keyBytes = hkdfDeriveKey(
                    dbUrl.getBytes(StandardCharsets.UTF_8),
                    "keycloak-pii-encryption".getBytes(StandardCharsets.UTF_8),
                    32
            );
            // Do NOT log the key material — log a redacted indicator only.
            Logger.getLogger(EncryptionUtils.class).warn("Encryption key was derived from JDBC URL using HKDF/HmacSHA256. Set KC_PII_ENCKEY explicitly to avoid key changes on DB migration.");
        } else {
            keyBytes = rawkey.getBytes(StandardCharsets.UTF_8);
        }
        SecretKeySpec genKey = new SecretKeySpec(keyBytes, "AES");
        validateKey(genKey);
        key = genKey;
        return key;
    }

    /**
     * Validates if the provided SecretKeySpec is a valid key.
     *
     * @param candidateKey SecretKeySpec
     */
    public static void validateKey(SecretKeySpec candidateKey) {
        try {
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, candidateKey, new GCMParameterSpec(GCM_TAG_LENGTH, new byte[GCM_IV_LENGTH]));
            cipher.doFinal("test".getBytes(StandardCharsets.UTF_8));
        } catch (InvalidAlgorithmParameterException | InvalidKeyException | NoSuchAlgorithmException | BadPaddingException | IllegalBlockSizeException | NoSuchPaddingException e) {
            throw new IllegalArgumentException("Invalid encryption key for algorithm " + ALGORITHM, e);
        }
    }

    /**
     * Derives a key of {@code length} bytes using HKDF (RFC 5869) with HmacSHA256.
     *
     * <p>HKDF-Extract computes {@code PRK = HMAC-SHA256(salt, ikm)}, then
     * HKDF-Expand produces {@code OKM = HMAC-SHA256(PRK, info || 0x01)}.
     * A single expand iteration is sufficient because HmacSHA256 already
     * outputs 32 bytes, which covers the largest AES key size.
     *
     * @param ikm    input key material (e.g. raw DB URL bytes)
     * @param info   context label that binds the key to its purpose
     * @param length desired output length in bytes (must be ≤ 32 for this implementation)
     * @return derived key bytes
     */
    /** Package-private to allow direct unit testing. */
    static byte[] hkdfDeriveKey(byte[] ikm, byte[] info, int length)
            throws NoSuchAlgorithmException, InvalidKeyException {
        final String hmac = "HmacSHA256";
        // Fixed salt: the zero-octet string of HashLen bytes (RFC 5869 §2.2 default)
        byte[] salt = new byte[32];
        // Extract
        Mac mac = Mac.getInstance(hmac);
        mac.init(new SecretKeySpec(salt, hmac));
        byte[] prk = mac.doFinal(ikm);
        // Expand (single iteration — output is exactly HashLen = 32 bytes)
        mac.init(new SecretKeySpec(prk, hmac));
        mac.update(info);
        mac.update((byte) 0x01);
        return Arrays.copyOf(mac.doFinal(), length);
    }

    // Makes this class un-instantiatable
    private EncryptionUtils() {
    }

}
