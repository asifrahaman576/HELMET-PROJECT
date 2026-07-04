// Jest setup file
import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');
jest.mock('@react-native-firebase/app', () => ({}));
jest.mock('@react-native-firebase/auth', () => ({}));
jest.mock('@react-native-firebase/firestore', () => ({}));
jest.mock('react-native-ble-plx', () => ({}));
jest.mock('@react-native-community/geolocation', () => ({}));
jest.mock('react-native-permissions', () => require('react-native-permissions/mock'));
