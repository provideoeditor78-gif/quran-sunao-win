# Quran Sunao v6 verification
## Text
Compared bundled ref-v3 (Tanzil Uthmani) with npm quran-json 3.1.2. NOT independent (likely same lineage) and NOT a printed-Mushaf check. No text was changed.
Result (letters = consonant skeleton, ignoring alif/waw/ya/hamza spelling): {"total":6236,"other":6236,"exact":66,"letters":6236,"diff":0,"first":[]}
Differences are unreviewed. A hafiz/qari must proofread against the Mushaf.
## Para starts (Indo-Pak, per https://gtaf.org/support/why-do-the-starting-ayahs-of-some-juz-differ/)
4=3:92, 7=5:83, 11=9:94, 14=15:2 (was 15:1), 20=27:60, 21=29:45, 23=36:22 (was 36:28).
Single web source; check your Mushaf. Other paras not verified against a Mushaf.
## Automated (pass)
6236 ayat, 114 surah, para order, skip logic (skipped words/ayah, repeat), audio response validation.
## NOT tested
Recognition accuracy, wrong order, surah/para transitions, interruptions, false alarms, download cancel/retry, offline playback, restart, cleanup, permissions.
## Build
Web build passes. APK not built here (no Android SDK); GitHub Actions builds debug APK. Release APK/AAB not configured (needs your private signing key).
## Device checklist (all pending)
[ ] Vibrate test [ ] Mic meter moves [ ] "App ne suna" changes [ ] Deny mic: message [ ] Background then return
[ ] Download, cancel, retry [ ] Airplane mode: recite and play [ ] Restart: audio and record kept [ ] Delete audio
[ ] Para 1, 14, 23, 30 start correctly [ ] Skip word [ ] Skip ayah [ ] Wrong word [ ] Correct recitation: no vibrate
