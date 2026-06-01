import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import {
  FORCE_ASYNC_STORAGE_BACKEND,
  SecureStorageKeys,
  secureGetItem,
  secureRemoveItem,
  secureSetItem,
} from "@/lib/secureStorage";

describe("secureStorage — AsyncStorage backend (Pixel 7a workaround)", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it("uses AsyncStorage for writes while FORCE_ASYNC_STORAGE_BACKEND is enabled", async () => {
    expect(FORCE_ASYNC_STORAGE_BACKEND).toBe(true);

    await secureSetItem(SecureStorageKeys.safe, '{"theme":"dark"}');

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      SecureStorageKeys.safe,
      '{"theme":"dark"}'
    );
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("reads values from AsyncStorage", async () => {
    await AsyncStorage.setItem(SecureStorageKeys.salt, "abc123");

    await expect(secureGetItem(SecureStorageKeys.salt)).resolves.toBe("abc123");
  });

  it("migrates a SecureStore value into AsyncStorage on first read", async () => {
    (SecureStore.getItemAsync as jest.Mock).mockImplementation(async (key: string) => {
      if (key === SecureStorageKeys.encrypted) return "cipher-text";
      return null;
    });

    const value = await secureGetItem(SecureStorageKeys.encrypted);

    expect(value).toBe("cipher-text");
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      SecureStorageKeys.encrypted,
      "cipher-text"
    );
    const stored = await AsyncStorage.getItem(SecureStorageKeys.encrypted);
    expect(stored).toBe("cipher-text");
  });

  it("removes values from AsyncStorage on secureRemoveItem", async () => {
    await AsyncStorage.setItem(SecureStorageKeys.authPolicy, "{}");

    await secureRemoveItem(SecureStorageKeys.authPolicy);

    expect(await AsyncStorage.getItem(SecureStorageKeys.authPolicy)).toBeNull();
  });
});
