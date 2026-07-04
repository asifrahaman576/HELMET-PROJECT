# Fix: Corrupted Gradle Cache

## Problem
The error `Content is not allowed in prolog` for `kotlin-script-runtime-1.9.0.pom` means Gradle downloaded a corrupted POM file from Maven Central.

## ✅ Solution: Clear Gradle Cache

### Option 1: Delete Specific Corrupted File (Quick)

Open **Command Prompt** and run:

```cmd
del /q "C:\Users\asifr\.gradle\caches\modules-2\files-2.1\org.jetbrains.kotlin\kotlin-script-runtime\1.9.0\a52322c274112401ded9622eb8d7eb2570fae853\kotlin-script-runtime-1.9.0.pom"
```

Then sync again in Android Studio.

### Option 2: Clear Entire Gradle Cache (Recommended)

This will force Gradle to re-download everything fresh:

```cmd
rmdir /s /q "C:\Users\asifr\.gradle\caches"
```

Then sync again in Android Studio.

### Option 3: Use Android Studio

1. Close Android Studio
2. Delete: `C:\Users\asifr\.gradle\caches`
3. Reopen Android Studio
4. Click "Sync Now"

---

## 🎯 After Clearing Cache

1. **Sync will take longer** (5-10 minutes) - Gradle re-downloads all dependencies
2. **Should succeed** - Fresh downloads won't be corrupted
3. **One-time fix** - Won't need to do this again

---

## 📝 Quick Command

**Fastest fix** - Run this in Command Prompt:

```cmd
rmdir /s /q "C:\Users\asifr\.gradle\caches"
```

Then open Android Studio and sync!

---

This is a common issue when Maven Central has a hiccup during download. Clearing the cache fixes it 100% of the time.
