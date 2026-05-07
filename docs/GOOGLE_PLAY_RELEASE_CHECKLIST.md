# Google Play Release Checklist

## 1) App Identity
- [ ] `android.package` is unique and final in `app.json`
- [ ] `version` updated for release
- [ ] `versionCode` increments each release

## 2) Build & Signing
- [ ] Login: `npx eas login`
- [ ] Configure build: `eas.json` ready
- [ ] Production build: `npx eas build -p android --profile production`
- [ ] Use Google Play App Signing (recommended)

## 3) Store Listing
- [ ] App name and short/long descriptions
- [ ] 512x512 app icon
- [ ] Feature graphic (1024x500)
- [ ] Minimum 2 phone screenshots

## 4) Policy & Compliance
- [ ] Privacy policy URL published
- [ ] Data safety form completed
- [ ] Notification permission usage explained

## 5) Release Flow
- [ ] Upload AAB to Internal testing
- [ ] Test install and notifications
- [ ] Promote to Closed/Open/Production

## Helpful Commands
```bash
npx expo-doctor
npm run lint
npm run typecheck
npx eas build -p android --profile production
npx eas submit -p android --profile production
```
