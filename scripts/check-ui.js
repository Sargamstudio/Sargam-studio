const fs = require('node:fs');
const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]);
const idSet = new Set(ids);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
const pages = new Set([...html.matchAll(/\bid=["']page-([^"']+)["']/g)].map((m) => m[1]));
const aliases = { home: 'moment', discover: 'moment', activity: 'message', profile: 'me' };
const routes = [
  ...[...html.matchAll(/\bdata-tab=["']([^"']+)["']/g)].map((m) => m[1]),
  ...[...html.matchAll(/\bdata-go=["']([^"']+)["']/g)].map((m) => m[1]),
];
const missingRoutes = [...new Set(routes)].filter((route) => !pages.has(aliases[route] || route));
const requiredIds = [
  'menuBtn', 'drawerClose', 'profileSettingsBtn', 'recordBtn',
  'keepRecordingBtn', 'downloadBtn', 'playBtn', 'authForm',
  'authClose', 'messageBackBtn', 'refreshProfileBtn', 'logoutBtn',
  'createPartyBtn', 'joinPartyBtn', 'refreshPartyBtn',
  'partyMicToggle', 'partyLiveExit', 'partyLivePanel',
  'partyLiveStatus', 'partyLivePeople', 'partyRemoteAudio',
];
const missingIds = requiredIds.filter((id) => !idSet.has(id));
const drawerActions = [...html.matchAll(/\bdata-drawer-action=["']([^"']+)["']/g)].map((m) => m[1]);
const missingDrawerPanels = [...new Set(drawerActions)].filter((name) => !idSet.has('drawer' + name[0].toUpperCase() + name.slice(1)));
const collectionSelectorMisuse = app.match(/(?<!\$)\$\([^)]*\)\.(?:forEach|map|filter|find|some|every)\(/g) || [];
const availableLanguages = [...html.matchAll(/data-language=["']([^"']+)["']/g)].map((m) => m[1]);
const dictionaryLanguages = new Set([...app.matchAll(/^\s{1,}([A-Za-z]+):\{welcome:/gm)].map((m) => m[1]));
const missingLanguageDictionaries = availableLanguages.filter((language) => !dictionaryLanguages.has(language));

if (duplicates.length || missingRoutes.length || missingIds.length || missingDrawerPanels.length || collectionSelectorMisuse.length || missingLanguageDictionaries.length) {
  console.error(JSON.stringify({ duplicates, missingRoutes, missingIds, missingDrawerPanels, collectionSelectorMisuse, missingLanguageDictionaries }, null, 2));
  process.exit(1);
}
const languageFunction = app.slice(app.indexOf('function applyAppLanguage'), app.indexOf("if(languageScreen)"));
if (!languageFunction.includes("const nav=$$('.tab')")) {
  console.error('Language application must use a collection selector for navigation tabs.');
  process.exit(1);
}
if (!app.includes("document.getElementById('page-'+name)")) {
  console.error('Navigation must validate the destination page before switching.');
  process.exit(1);
}
console.log('Sargam UI checks passed: unique IDs, navigation routes, drawer panels, core controls, language dictionaries and selector usage.');
