import { jest } from '@jest/globals';

// Testlerde yerel AsyncStorage yerine bellekteki sahte sürüm kullanılır
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
