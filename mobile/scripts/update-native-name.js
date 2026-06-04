const fs = require('fs');
const path = require('path');

// 1. Setup paths
const mobileDir = path.join(__dirname, '..');
const configPath = path.join(mobileDir, 'app.json');
const androidDir = path.join(mobileDir, 'android');
const iosDir = path.join(mobileDir, 'ios');

// Helper to recursively find a file
function findFile(dir, fileName) {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      const found = findFile(filePath, fileName);
      if (found) return found;
    } else if (file === fileName) {
      return filePath;
    }
  }
  return null;
}

// Helper to copy directory recursively
function copyFolderRecursiveSync(source, target) {
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }
  if (fs.lstatSync(source).isDirectory()) {
    const files = fs.readdirSync(source);
    files.forEach((file) => {
      const curSource = path.join(source, file);
      const curTarget = path.join(target, file);
      if (fs.lstatSync(curSource).isDirectory()) {
        copyFolderRecursiveSync(curSource, curTarget);
      } else {
        fs.writeFileSync(curTarget, fs.readFileSync(curSource));
      }
    });
  }
}

// Helper to delete directory recursively
function deleteFolderRecursiveSync(directoryPath) {
  if (fs.existsSync(directoryPath)) {
    fs.readdirSync(directoryPath).forEach((file) => {
      const curPath = path.join(directoryPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        deleteFolderRecursiveSync(curPath);
      } else {
        fs.unlinkSync(curPath);
      }
    });
    fs.rmdirSync(directoryPath);
  }
}

// Helper to delete empty parent directories up to a limit
function cleanEmptyParents(dir, limitDir) {
  let current = dir;
  while (current !== limitDir) {
    if (fs.existsSync(current) && fs.readdirSync(current).length === 0) {
      fs.rmdirSync(current);
      current = path.dirname(current);
    } else {
      break;
    }
  }
}

// Helper to replace text in file
function replaceInFileSync(filePath, search, replacement) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes(search)) {
    content = content.split(search).join(replacement);
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

// Helper to replace regex in file
function replaceRegexInFileSync(filePath, regex, replacement) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  if (regex.test(content)) {
    content = content.replace(regex, replacement);
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

// Helper to recursively process text files in a directory and replace strings
const TEXT_EXTS = ['.plist', '.pbxproj', '.h', '.mm', '.m', '.storyboard', '.xcconfig', '.json', '.js', '.ts', '.tsx', '.gradle', '.xml'];
function replaceStringsInDir(dir, search, replacement) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (file !== 'build' && file !== 'node_modules' && file !== 'Pods' && !file.endsWith('.xcassets')) {
        replaceStringsInDir(filePath, search, replacement);
      }
    } else {
      const ext = path.extname(file).toLowerCase();
      if (TEXT_EXTS.includes(ext) || file === 'Podfile') {
        replaceInFileSync(filePath, search, replacement);
      }
    }
  }
}

try {
  // 1. Read and parse app.json
  if (!fs.existsSync(configPath)) {
    console.error(`[Error] Configuration file not found at: ${configPath}`);
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const targetName = config.name; // Internal app name e.g. Capsulit
  const displayName = config.displayName; // Display name e.g. Capsulit
  const targetAppId = config.appId || 'com.capsulit.app'; // Package ID
  const version = config.version || '1.0.0';
  const build = config.build || 1;

  if (!targetName || !displayName) {
    console.error('[Error] name or displayName not found in app.json');
    process.exit(1);
  }

  console.log(`[Sync] Target configuration:`);
  console.log(`       Name: "${targetName}"`);
  console.log(`       Display Name: "${displayName}"`);
  console.log(`       App ID / Package: "${targetAppId}"`);
  console.log(`       Version: "${version}"`);
  console.log(`       Build: ${build}`);

  // ----------------------------------------------------
  // 2. DETECT CURRENT STATE FROM FILES
  // ----------------------------------------------------
  
  // Find MainActivity.java to detect old app name and package name
  const javaSrcRoot = path.join(androidDir, 'app/src/main/java');
  const mainActivityPath = findFile(javaSrcRoot, 'MainActivity.java');
  if (!mainActivityPath) {
    console.error('[Error] MainActivity.java not found. Android project might be corrupted.');
    process.exit(1);
  }

  const mainActivityContent = fs.readFileSync(mainActivityPath, 'utf8');
  
  // Extract current package name from: package com.somepkg;
  const packageMatch = mainActivityContent.match(/package\s+([\w.]+);/);
  if (!packageMatch) {
    console.error('[Error] Could not parse package name from MainActivity.java');
    process.exit(1);
  }
  const currentPackage = packageMatch[1];

  // Extract current internal app name from: return "AppName";
  const appNameMatch = mainActivityContent.match(/return\s+["']([^"']+)["'];/);
  if (!appNameMatch) {
    console.error('[Error] Could not parse app component name from MainActivity.java');
    process.exit(1);
  }
  const currentAppName = appNameMatch[1];

  console.log(`[Sync] Current detected state:`);
  console.log(`       Current Name: "${currentAppName}"`);
  console.log(`       Current Package: "${currentPackage}"`);

  // ----------------------------------------------------
  // 3. ANDROID SYNCHRONIZATION
  // ----------------------------------------------------

  // 3.1 Rename Android Package Directories & Files if changed
  if (currentPackage !== targetAppId) {
    console.log(`[Android] Package name changing from "${currentPackage}" to "${targetAppId}"`);
    
    const srcDirs = ['main', 'debug', 'release'];
    const currentSubPath = currentPackage.split('.').join('/');
    const targetSubPath = targetAppId.split('.').join('/');

    srcDirs.forEach((srcDir) => {
      const javaDir = path.join(androidDir, 'app/src', srcDir, 'java');
      const oldPackDir = path.join(javaDir, currentSubPath);
      const newPackDir = path.join(javaDir, targetSubPath);

      if (fs.existsSync(oldPackDir)) {
        console.log(`          Moving ${srcDir} files to new package structure...`);
        copyFolderRecursiveSync(oldPackDir, newPackDir);
        deleteFolderRecursiveSync(oldPackDir);
        cleanEmptyParents(path.dirname(oldPackDir), javaDir);
      }
    });

    // Replace package definitions inside all moved java files
    srcDirs.forEach((srcDir) => {
      const javaDir = path.join(androidDir, 'app/src', srcDir, 'java');
      const newPackDir = path.join(javaDir, targetSubPath);
      if (fs.existsSync(newPackDir)) {
        const javaFiles = fs.readdirSync(newPackDir).filter(f => f.endsWith('.java'));
        javaFiles.forEach((file) => {
          const filePath = path.join(newPackDir, file);
          replaceInFileSync(filePath, `package ${currentPackage};`, `package ${targetAppId};`);
          replaceInFileSync(filePath, `import ${currentPackage}.`, `import ${targetAppId}.`);
        });
      }
    });
  }

  // 3.2 Update MainActivity.java internal app component name
  const updatedMainActivityPath = findFile(javaSrcRoot, 'MainActivity.java');
  if (updatedMainActivityPath && currentAppName !== targetName) {
    replaceInFileSync(updatedMainActivityPath, `return "${currentAppName}";`, `return "${targetName}";`);
    console.log(`[Android] Updated MainActivity.java component name to "${targetName}"`);
  }

  // 3.3 Update build.gradle (namespace, applicationId, versions)
  const buildGradlePath = path.join(androidDir, 'app', 'build.gradle');
  if (fs.existsSync(buildGradlePath)) {
    // Update namespace
    replaceRegexInFileSync(buildGradlePath, /namespace\s+["'][\w.]+["']/, `namespace "${targetAppId}"`);
    // Update applicationId
    replaceRegexInFileSync(buildGradlePath, /applicationId\s+["'][\w.]+["']/, `applicationId "${targetAppId}"`);
    
    // Update versionCode
    replaceRegexInFileSync(buildGradlePath, /(versionCode\s+)(\d+)/, `$1${build}`);
    // Update versionName
    replaceRegexInFileSync(buildGradlePath, /(versionName\s+)(["'])(.*?)(["'])/, `$1$2${version}$4`);

    console.log(`[Android] Updated build.gradle with new App ID, namespace, version and build`);
  }

  // 3.4 Update strings.xml (App Title)
  const stringsXmlPath = path.join(androidDir, 'app/src/main/res/values/strings.xml');
  if (fs.existsSync(stringsXmlPath)) {
    replaceRegexInFileSync(stringsXmlPath, /(<string name="app_name">)(.*?)(<\/string>)/, `$1${displayName}$3`);
    console.log(`[Android] Updated strings.xml app name to "${displayName}"`);
  }

  // 3.5 Update settings.gradle
  const settingsGradlePath = path.join(androidDir, 'settings.gradle');
  if (fs.existsSync(settingsGradlePath)) {
    replaceRegexInFileSync(settingsGradlePath, /rootProject\.name\s*=\s*['"][\w.-]+['"]/, `rootProject.name = '${targetName}'`);
    console.log(`[Android] Updated settings.gradle rootProject.name to '${targetName}'`);
  }

  // ----------------------------------------------------
  // 4. IOS SYNCHRONIZATION
  // ----------------------------------------------------

  // Find the current Xcode project name (should end in .xcodeproj)
  const xcodeProjFile = fs.readdirSync(iosDir).find(f => f.endsWith('.xcodeproj'));
  if (!xcodeProjFile) {
    console.error('[Error] Xcode project file not found in ios directory');
    process.exit(1);
  }
  const currentIosName = xcodeProjFile.replace('.xcodeproj', '');
  console.log(`[iOS] Current Xcode project name: "${currentIosName}"`);

  // 4.1 Rename project files and directories if app name changed
  if (currentIosName !== targetName) {
    console.log(`[iOS] Renaming Xcode project structure from "${currentIosName}" to "${targetName}"`);

    const pathsToRename = [
      { from: path.join(iosDir, currentIosName), to: path.join(iosDir, targetName) },
      { from: path.join(iosDir, `${currentIosName}Tests`), to: path.join(iosDir, `${targetName}Tests`) },
      { from: path.join(iosDir, `${currentIosName}.xcodeproj`), to: path.join(iosDir, `${targetName}.xcodeproj`) },
      { from: path.join(iosDir, `${currentIosName}.xcworkspace`), to: path.join(iosDir, `${targetName}.xcworkspace`) },
    ];

    pathsToRename.forEach((p) => {
      if (fs.existsSync(p.from)) {
        fs.renameSync(p.from, p.to);
        console.log(`      Renamed: ${path.basename(p.from)} -> ${path.basename(p.to)}`);
      }
    });

    // Rename specific files inside directories
    const testFileOld = path.join(iosDir, `${targetName}Tests`, `${currentIosName}Tests.m`);
    const testFileNew = path.join(iosDir, `${targetName}Tests`, `${targetName}Tests.m`);
    if (fs.existsSync(testFileOld)) {
      fs.renameSync(testFileOld, testFileNew);
      console.log(`      Renamed test file: ${path.basename(testFileOld)} -> ${path.basename(testFileNew)}`);
    }



    // Now replace occurrences of old name in all project files
    console.log(`      Replacing occurrences of "${currentIosName}" with "${targetName}" in files...`);
    replaceStringsInDir(iosDir, currentIosName, targetName);
  }

  // 4.1.1 Rename any xcscheme file in xcshareddata/xcschemes that does not match targetName
  const schemesDir = path.join(iosDir, `${targetName}.xcodeproj`, 'xcshareddata', 'xcschemes');
  if (fs.existsSync(schemesDir)) {
    const schemeFiles = fs.readdirSync(schemesDir);
    schemeFiles.forEach((file) => {
      if (file.endsWith('.xcscheme') && file !== `${targetName}.xcscheme`) {
        const oldSchemePath = path.join(schemesDir, file);
        const newSchemePath = path.join(schemesDir, `${targetName}.xcscheme`);
        fs.renameSync(oldSchemePath, newSchemePath);
        console.log(`[iOS] Renamed scheme file: ${file} -> ${targetName}.xcscheme`);
        // Also perform replacements inside the renamed scheme file
        replaceInFileSync(newSchemePath, currentIosName, targetName);
        replaceInFileSync(newSchemePath, 'TempApp', targetName);
      }
    });
  }

  // 4.2 Update bundle identifier in Xcode project settings
  const pbxprojPath = path.join(iosDir, `${targetName}.xcodeproj`, 'project.pbxproj');
  if (fs.existsSync(pbxprojPath)) {
    // Replace all bundle ID settings with targetAppId
    replaceRegexInFileSync(
      pbxprojPath,
      /PRODUCT_BUNDLE_IDENTIFIER\s*=\s*["']?org\.reactjs\.native\.example\.\$\(PRODUCT_NAME:rfc1034identifier\)["']?;/g,
      `PRODUCT_BUNDLE_IDENTIFIER = "${targetAppId}";`
    );
    replaceRegexInFileSync(
      pbxprojPath,
      /PRODUCT_BUNDLE_IDENTIFIER\s*=\s*["']?com\.tempapp["']?;/g,
      `PRODUCT_BUNDLE_IDENTIFIER = "${targetAppId}";`
    );
    console.log(`[iOS] Updated PRODUCT_BUNDLE_IDENTIFIER to "${targetAppId}" in project.pbxproj`);
  }

  // 4.3 Update versions in plist files
  const infoPlists = [
    path.join(iosDir, targetName, 'Info.plist'),
    path.join(iosDir, `${targetName}Tests`, 'Info.plist')
  ];

  infoPlists.forEach((plistPath) => {
    if (fs.existsSync(plistPath)) {
      // CFBundleDisplayName
      replaceRegexInFileSync(plistPath, /(<key>CFBundleDisplayName<\/key>\s*<string>)(.*?)(<\/string>)/, `$1${displayName}$3`);
      // CFBundleShortVersionString (Version)
      replaceRegexInFileSync(plistPath, /(<key>CFBundleShortVersionString<\/key>\s*<string>)(.*?)(<\/string>)/, `$1${version}$3`);
      // CFBundleVersion (Build)
      replaceRegexInFileSync(plistPath, /(<key>CFBundleVersion<\/key>\s*<string>)(.*?)(<\/string>)/, `$1${build}$3`);
    }
  });
  console.log(`[iOS] Updated display name, version, and build in Info.plists`);

  console.log('[Sync] Native configurations updated successfully!');
} catch (error) {
  console.error('[Error] Synchronization failed:', error);
  process.exit(1);
}
