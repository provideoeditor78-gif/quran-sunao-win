import {readFileSync,writeFileSync} from "node:fs";
const f="android/app/build.gradle";
writeFileSync(f,readFileSync(f,"utf8").replace(/versionCode \d+/,"versionCode 6").replace(/versionName "[^"]*"/,'versionName "6.0"'));
