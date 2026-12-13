import { TurboModule, TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  setLockScreen(file: string): Promise<void>;
  currentActivity(): string;
}

export default TurboModuleRegistry.getEnforcing<Spec>('LockScreenBridge');
