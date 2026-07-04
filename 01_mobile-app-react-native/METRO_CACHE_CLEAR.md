# Metro Cache Clear Instructions

Metro is running but still showing the module resolution error for `@navigation/AppNavigator`.

## Steps to Clear Cache Completely:

1. **Stop Metro** (press 'x' in the Metro terminal or Ctrl+C)

2. **Clear all caches**:
   ```cmd
   cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
   rd /s /q node_modules\.cache
   rd /s /q %TEMP%\metro-*
   rd /s /q %TEMP%\haste-map-*
   ```

3. **Restart Metro with reset**:
   ```cmd
   npm start -- --reset-cache
   ```

4. **In a NEW terminal, rebuild**:
   ```cmd
   cd C:\Users\asifr\.gemini\antigravity\scratch\helmet-safety-app
   npm run android
   ```

## Why This Is Needed

Metro caches the module resolution map. Even with `--reset-cache`, sometimes the Babel cache persists. The manual cache deletion ensures a completely fresh start.

The `@navigation` and `@context` aliases are correctly configured in `babel.config.js` and `tsconfig.json`, but Metro needs to rebuild its entire module map to recognize them.
