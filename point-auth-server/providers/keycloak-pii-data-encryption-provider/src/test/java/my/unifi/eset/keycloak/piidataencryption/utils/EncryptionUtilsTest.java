/*
 * Copyright (C) 2025 Silvio Rainoldi <ianaz90@gmail.com>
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

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import uk.org.webcompere.systemstubs.environment.EnvironmentVariables;
import uk.org.webcompere.systemstubs.jupiter.SystemStub;
import uk.org.webcompere.systemstubs.jupiter.SystemStubsExtension;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(SystemStubsExtension.class)
class EncryptionUtilsTest {

    @SystemStub
    private EnvironmentVariables environmentVariables;

    private static final String ENV_VAR_KEY = "KC_PII_ENCKEY";
    /** 16-byte key → AES-128. Valid for AES (16 / 24 / 32 bytes). */
    private static final String VALID_ENC_KEY = "1234567891123456";

    @BeforeEach
    void setUp() {
        // Reset cached key so each test starts from a clean state.
        EncryptionUtils.key = null;
        environmentVariables.set(ENV_VAR_KEY, VALID_ENC_KEY);
    }

    // ── encryptValue / decryptValue round-trip ────────────────────────────────

    @Test
    void encryptValue_producesEncryptedOutput() {
        String encrypted = EncryptionUtils.encryptValue("test");
        assertTrue(encrypted.startsWith(EncryptionUtils.CIPHERTEXT_PREFIX));
        assertNotEquals("test", encrypted);
    }

    @Test
    void encryptValue_roundTrip() {
        String plaintext = "hello world";
        String encrypted = EncryptionUtils.encryptValue(plaintext);
        assertEquals(plaintext, EncryptionUtils.decryptValue(encrypted));
    }

    @Test
    void encryptValue_nullInput_returnsNull() {
        assertNull(EncryptionUtils.encryptValue(null));
    }

    @Test
    void encryptValue_alreadyEncrypted_isNotDoubleEncrypted() {
        String once = EncryptionUtils.encryptValue("sensitive");
        String twice = EncryptionUtils.encryptValue(once);
        // Should be identical — the prefix guard prevents re-encryption.
        assertEquals(once, twice);
    }

    @Test
    void encryptValue_nonDeterministic_randomIvPerCall() {
        // GCM with a fresh IV each time: two encryptions of the same value must differ.
        String a = EncryptionUtils.encryptValue("same input");
        String b = EncryptionUtils.encryptValue("same input");
        assertNotEquals(a, b, "Each encryption must use a unique IV");
    }

    // ── decryptValue ──────────────────────────────────────────────────────────

    @Test
    void decryptValue_survivesKeyCacheReset() throws NoSuchAlgorithmException, InvalidKeyException {
        // Encrypt with the cached key, then evict the cache and reload — decryption must
        // still succeed, proving the key derivation path is deterministic across resets.
        String ciphertext = EncryptionUtils.encryptValue("test");
        EncryptionUtils.key = null;
        EncryptionUtils.getEncryptionKey();
        assertEquals("test", EncryptionUtils.decryptValue(ciphertext));
    }

    @Test
    void decryptValue_plaintext_passthroughUnchanged() {
        // Values without the prefix must be returned as-is (migration / mixed-state support).
        assertEquals("not encrypted", EncryptionUtils.decryptValue("not encrypted"));
    }

    @Test
    void decryptValue_tamperedCiphertext_returnsTamperedValue() {
        // AES/GCM tag verification will fail on tampered bytes. Current behaviour:
        // swallow the exception and return the raw (unusable) ciphertext.
        // This test documents that contract; a future improvement may surface the error.
        String tampered = EncryptionUtils.CIPHERTEXT_PREFIX + "dGhpcyBpcyBub3QgdmFsaWQ=";
        assertEquals(tampered, EncryptionUtils.decryptValue(tampered));
    }

    // ── isEncryptedValue ──────────────────────────────────────────────────────

    @Test
    void isEncryptedValue_prefixedString_returnsTrue() {
        assertTrue(EncryptionUtils.isEncryptedValue(EncryptionUtils.CIPHERTEXT_PREFIX + "anything"));
    }

    @Test
    void isEncryptedValue_plaintext_returnsFalse() {
        assertFalse(EncryptionUtils.isEncryptedValue("plaintext"));
    }

    @Test
    void isEncryptedValue_null_returnsFalse() {
        assertFalse(EncryptionUtils.isEncryptedValue(null));
    }

    // ── getEncryptionKey ──────────────────────────────────────────────────────

    @Test
    void getEncryptionKey_validKey_succeeds() {
        assertDoesNotThrow(() -> EncryptionUtils.getEncryptionKey());
    }

    @Test
    void getEncryptionKey_invalidKeySize_throwsWithMessage() {
        environmentVariables.set(ENV_VAR_KEY, "tooshort");

        Throwable thrown = assertThrows(IllegalArgumentException.class,
                () -> EncryptionUtils.getEncryptionKey());

        assertEquals("Invalid encryption key for algorithm " + EncryptionUtils.ALGORITHM, thrown.getMessage());
    }

    @Test
    void getEncryptionKey_invalidThenValid_recovers() {
        environmentVariables.set(ENV_VAR_KEY, "tooshort");
        assertThrows(RuntimeException.class, () -> EncryptionUtils.getEncryptionKey());

        // Key must NOT have been cached after a failed validation.
        EncryptionUtils.key = null;
        environmentVariables.set(ENV_VAR_KEY, VALID_ENC_KEY);
        assertDoesNotThrow(() -> EncryptionUtils.getEncryptionKey(),
                "Must succeed once a valid key is supplied");
    }

    // ── validateKey ───────────────────────────────────────────────────────────

    @Test
    void validateKey_validKey_doesNotThrow() {
        SecretKeySpec key = new SecretKeySpec(VALID_ENC_KEY.getBytes(), "AES");
        assertDoesNotThrow(() -> EncryptionUtils.validateKey(key));
    }

    @Test
    void validateKey_invalidKey_throwsIllegalArgument() {
        SecretKeySpec bad = new SecretKeySpec("bad_length_key".getBytes(), "AES");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> EncryptionUtils.validateKey(bad));

        assertTrue(ex.getMessage().contains("Invalid encryption key for algorithm " + EncryptionUtils.ALGORITHM));
    }

    // ── hkdfDeriveKey ─────────────────────────────────────────────────────────

    @Test
    void hkdfDeriveKey_isDeterministic() throws NoSuchAlgorithmException, InvalidKeyException {
        byte[] ikm  = "jdbc:postgresql://host/db".getBytes(StandardCharsets.UTF_8);
        byte[] info = "keycloak-pii-encryption".getBytes(StandardCharsets.UTF_8);
        byte[] k1 = EncryptionUtils.hkdfDeriveKey(ikm, info, 32);
        byte[] k2 = EncryptionUtils.hkdfDeriveKey(ikm, info, 32);
        assertArrayEquals(k1, k2, "Same inputs must produce identical derived keys");
    }

    @Test
    void hkdfDeriveKey_differentInputs_differentOutput() throws NoSuchAlgorithmException, InvalidKeyException {
        byte[] info = "keycloak-pii-encryption".getBytes(StandardCharsets.UTF_8);
        byte[] k1 = EncryptionUtils.hkdfDeriveKey("jdbc:postgresql://host/db1".getBytes(StandardCharsets.UTF_8), info, 32);
        byte[] k2 = EncryptionUtils.hkdfDeriveKey("jdbc:postgresql://host/db2".getBytes(StandardCharsets.UTF_8), info, 32);
        assertFalse(java.util.Arrays.equals(k1, k2), "Different IKM must produce different derived keys");
    }

    @Test
    void hkdfDeriveKey_outputLength_matchesRequest() throws NoSuchAlgorithmException, InvalidKeyException {
        byte[] ikm  = "any-input".getBytes(StandardCharsets.UTF_8);
        byte[] info = "keycloak-pii-encryption".getBytes(StandardCharsets.UTF_8);
        assertEquals(32, EncryptionUtils.hkdfDeriveKey(ikm, info, 32).length);
        assertEquals(16, EncryptionUtils.hkdfDeriveKey(ikm, info, 16).length);
    }

    @Test
    void hkdfDeriveKey_producesValidAes256Key() throws NoSuchAlgorithmException, InvalidKeyException {
        byte[] ikm  = "jdbc:postgresql://host/db".getBytes(StandardCharsets.UTF_8);
        byte[] info = "keycloak-pii-encryption".getBytes(StandardCharsets.UTF_8);
        byte[] keyBytes = EncryptionUtils.hkdfDeriveKey(ikm, info, 32);
        SecretKeySpec derived = new SecretKeySpec(keyBytes, "AES");
        assertDoesNotThrow(() -> EncryptionUtils.validateKey(derived));
    }
}
