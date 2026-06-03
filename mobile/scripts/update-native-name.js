const fs = require('fs');
const path = require('path');

// Paths to configurations
const configPath = path.join(__dirname, '..', 'app.json');
const androidStringsPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
const iosInfoPlistPath = path.join(__dirname, '..', 'ios', 'TempApp', 'Info.plist');

try {
  // 1. Read app.json
  if (!fs.existsSync(configPath)) {
    console.error(`[Error] Configuration file not found at: ${configPath}`);
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const displayName = config.displayName;

  if (!displayName) {
    console.error('[Error] displayName not found in app.json');
    process.exit(1);
  }

  console.log(`[Update] Synchronizing app display name to: "${displayName}"...`);

  // 2. Update Android strings.xml
  if (fs.existsSync(androidStringsPath)) {
    let stringsXml = fs.readFileSync(androidStringsPath, 'utf8');
    const androidRegex = /(<string name="app_name">)(.*?)(<\/string>)/;
    if (androidRegex.test(stringsXml)) {
      stringsXml = stringsXml.replace(androidRegex, `$1${displayName}$3`);
      fs.writeFileSync(androidStringsPath, stringsXml, 'utf8');
      console.log(`[Success] Updated Android app_name in strings.xml`);
    } else {
      console.warn(`[Warning] Could not find <string name="app_name"> tag in ${androidStringsPath}`);
    }
  } else {
    console.warn(`[Warning] Android strings.xml not found at: ${androidStringsPath}`);
  }

  // 3. Update iOS Info.plist
  if (fs.existsSync(iosInfoPlistPath)) {
    let infoPlist = fs.readFileSync(iosInfoPlistPath, 'utf8');
    const iosRegex = /(<key>CFBundleDisplayName<\/key>\s*<string>)(.*?)(<\/string>)/;
    if (iosRegex.test(infoPlist)) {
      infoPlist = infoPlist.replace(iosRegex, `$1${displayName}$3`);
      fs.writeFileSync(iosInfoPlistPath, infoPlist, 'utf8');
      console.log(`[Success] Updated iOS CFBundleDisplayName in Info.plist`);
    } else {
      console.warn(`[Warning] Could not find <key>CFBundleDisplayName</key> followed by <string> tag in ${iosInfoPlistPath}`);
    }
  } else {
    console.warn(`[Warning] iOS Info.plist not found at: ${iosInfoPlistPath}`);
  }

  console.log('[Update] App name synchronization completed successfully!');
} catch (error) {
  console.error('[Error] Failed to synchronize app name:', error.message);
  process.exit(1);
}
