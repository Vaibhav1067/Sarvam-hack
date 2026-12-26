/** Small things kept on this phone, in the iOS Keychain or the Android Keystore. The family's code lives here. */
import * as SecureStore from "expo-secure-store";

export const keep = {
  read: (name: string) => SecureStore.getItemAsync(name).catch(() => null),
  write: (name: string, value: string) => SecureStore.setItemAsync(name, value),
  forget: (name: string) => SecureStore.deleteItemAsync(name),
};
