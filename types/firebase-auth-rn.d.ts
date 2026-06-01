import type AsyncStorage from "@react-native-async-storage/async-storage";
import type { Persistence } from "firebase/auth";

/**
 * React Native persistence helper used by Metro; omitted from default web typings.
 * @see https://firebase.google.com/docs/auth/web/start#react-native
 */
declare module "firebase/auth" {
  export function getReactNativePersistence(
    storage: typeof AsyncStorage
  ): Persistence;
}
