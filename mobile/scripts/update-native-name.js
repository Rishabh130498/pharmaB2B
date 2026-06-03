const fs = require('fs');
const path = require('path');

// Paths to configurations
const configPath = path.join(__dirname, '..', 'app.json');
const androidStringsPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
const androidGradlePath = path.join(__dirname, '..', 'android', 'app', 'build.gradle');
const iosInfoPlistPath = path.join(__dirname, '..', 'ios', 'TempApp', 'Info.plist');

try {
  // 1. Read app.json
  if (!fs.existsSync(configPath)) {
    console.error(`[Error] Configuration file not found at: ${configPath}`);
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const displayName = config.displayName;
  const version = config.version || '1.0.0';
  const build = config.build || 1;

  if (!displayName) {
    console.error('[Error] displayName not found in app.json');
    process.exit(1);
  }

  console.log(`[Update] Synchronizing app settings...`);
  console.log(`         Name: "${displayName}"`);
  console.log(`         Version: "${version}"`);
  console.log(`         Build: ${build}`);

  // 2. Update Android strings.xml (App Display Name)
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

  // 3. Update Android build.gradle (versionName & versionCode)
  if (fs.existsSync(androidGradlePath)) {
    let buildGradle = fs.readFileSync(androidGradlePath, 'utf8');
    
    // Replace versionCode
    const versionCodeRegex = /(versionCode\s+)(\d+)/;
    if (versionCodeRegex.test(buildGradle)) {
      buildGradle = buildGradle.replace(versionCodeRegex, `$1${build}`);
      console.log(`[Success] Updated Android versionCode to ${build}`);
    } else {
      console.warn(`[Warning] Could not find versionCode in build.gradle`);
    }

    // Replace versionName
    const versionNameRegex = /(versionName\s+)(["'])(.*?)(["'])/;
    if (versionNameRegex.test(buildGradle)) {
      buildGradle = buildGradle.replace(versionNameRegex, `$1$2${version}$4`);
      console.log(`[Success] Updated Android versionName to "${version}"`);
    } else {
      console.warn(`[Warning] Could not find versionName in build.gradle`);
    }

    fs.writeFileSync(androidGradlePath, buildGradle, 'utf8');
  } else {
    console.warn(`[Warning] Android build.gradle not found at: ${androidGradlePath}`);
  }

  // 4. Update iOS Info.plist (Display Name, ShortVersionString, Version)
  if (fs.existsSync(iosInfoPlistPath)) {
    let infoPlist = fs.readFileSync(iosInfoPlistPath, 'utf8');
    
    // CFBundleDisplayName
    const nameRegex = /(<key>CFBundleDisplayName<\/key>\s*<string>)(.*?)(<\/string>)/;
    if (nameRegex.test(infoPlist)) {
      infoPlist = infoPlist.replace(nameRegex, `$1${displayName}$3`);
      console.log(`[Success] Updated iOS CFBundleDisplayName to "${displayName}"`);
    }

    // CFBundleShortVersionString (Version)
    const shortVerRegex = /(<key>CFBundleShortVersionString<\/key>\s*<string>)(.*?)(<\/string>)/;
    if (shortVerRegex.test(infoPlist)) {
      infoPlist = infoPlist.replace(shortVerRegex, `$1${version}$3`);
      console.log(`[Success] Updated iOS CFBundleShortVersionString to "${version}"`);
    }

    // CFBundleVersion (Build)
    const bundleVerRegex = /(<key>CFBundleVersion<\/key>\s*<string>)(.*?)(<\/string>)/;
    if (bundleVerRegex.test(infoPlist)) {
      infoPlist = infoPlist.replace(bundleVerRegex, `$1${build}$3`);
      console.log(`[Success] Updated iOS CFBundleVersion to "${build}"`);
    }

    fs.writeFileSync(iosInfoPlistPath, infoPlist, 'utf8');
  } else {
    console.warn(`[Warning] iOS Info.plist not found at: ${iosInfoPlistPath}`);
  }

  console.log('[Update] App name and version synchronization completed successfully!');
} catch (error) {
  console.error('[Error] Failed to synchronize app settings:', error.message);
  process.exit(1);
}
