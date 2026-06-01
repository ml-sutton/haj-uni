import {
  SecureStorageKeys,
  secureGetItem,
  secureRemoveItem,
  secureSetItem,
} from "@/lib/secureStorage";
import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native";

const STORAGE_KEY = SecureStorageKeys.biometricEncryptionKey;

/**
 * Whether the current platform supports native biometric secure storage.
 *
 * @returns `true` on iOS and Android; `false` on web and other platforms.
 */
export function isNativeBiometricPlatform(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

/**
 * Whether the device can store and retrieve the session encryption key behind biometrics.
 *
 * @returns `true` when biometric hardware and enrolled biometrics are available.
 * @remarks Does not reflect the user's in-app "biometric login" preference—only device capability.
 * While using AsyncStorage for secrets, the key is not hardware-gated at rest (see `git-issue.md`).
 */
export async function isBiometricUnlockAvailable(): Promise<boolean> {
  if (!isNativeBiometricPlatform()) return false;
  if (!(await LocalAuthentication.hasHardwareAsync())) return false;
  return LocalAuthentication.isEnrolledAsync();
}

/**
 * Human-readable label for the primary biometric method on this device.
 *
 * @returns e.g. `"Face ID"`, `"Touch ID"`, `"Fingerprint"`, or `"Biometrics"`.
 */
export async function getBiometricUnlockLabel(): Promise<string> {
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
    return Platform.OS === "ios" ? "Face ID" : "Face unlock";
  }
  if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
    return Platform.OS === "ios" ? "Touch ID" : "Fingerprint";
  }
  if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
    return "Iris";
  }
  return "Biometrics";
}

/**
 * Stores the hex-encoded session encryption key for biometric unlock.
 *
 * @param hexKey - Session key derived from PIN (same key used for encrypted DB access).
 * @returns Resolves when the key is written.
 * @remarks **Security:** With AsyncStorage backend, the key is not in the hardware keystore.
 * Never log or transmit `hexKey`.
 */
export async function saveEncryptionKeyForBiometrics(hexKey: string): Promise<void> {
  await secureSetItem(STORAGE_KEY, hexKey);
}

/**
 * Retrieves the session encryption key stored for biometric unlock.
 *
 * @returns The hex key, or `null` if missing or read failed.
 * @remarks Call only immediately before decrypting user data; clear on logout via
 * {@link removeStoredEncryptionKey}.
 */
export async function getEncryptionKeyWithBiometrics(): Promise<string | null> {
  try {
    return await secureGetItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Deletes the biometric-protected encryption key from storage.
 *
 * @returns Resolves when deletion completes or the item was already absent.
 * @remarks Safe to call on logout or when the user disables biometric login.
 */
export async function removeStoredEncryptionKey(): Promise<void> {
  await secureRemoveItem(STORAGE_KEY);
}

/**
 * Re-saves the session encryption key for biometrics after a successful PIN unlock.
 *
 * @param hexKey - Current session encryption key.
 * @param biometricEnabled - User preference from safe preferences.
 * @returns Resolves when done; failures are swallowed (PIN login already succeeded).
 * @remarks Best-effort refresh so biometric unlock stays in sync with the latest PIN-derived key.
 */
export async function refreshBiometricEncryptionKeyIfEnabled(
  hexKey: string,
  biometricEnabled: boolean
): Promise<void> {
  if (!biometricEnabled || !isNativeBiometricPlatform()) return;
  if (!(await isBiometricUnlockAvailable())) return;
  try {
    await saveEncryptionKeyForBiometrics(hexKey);
  } catch {
    // Best-effort; PIN login still succeeded
  }
}
