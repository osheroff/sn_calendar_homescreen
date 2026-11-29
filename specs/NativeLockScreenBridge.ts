import { TurboModule, TurboModuleRegistry } from "react-native";

export interface Spec extends TurboModule {
  setLockScreen(file: string): Promise<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('LockScreenBridge')
