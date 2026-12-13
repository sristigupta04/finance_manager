const fs = require('fs');
const path = require('path');

// Basic file listing and size checks
function getFiles(dir, pattern) {
    let results = [];
    try {
        const list = fs.readdirSync(dir);
        list.forEach(file => {
            file = path.join(dir, file);
            if (fs.statSync(file).isDirectory()) {
                results = results.concat(getFiles(file, pattern));
            } else if (pattern.test(file)) {
                results.push(file);
            }
        });
    } catch (e) {}
    return results;
}

const claudeMdFiles = getFiles(process.cwd(), /CLAUDE\.md$|\.claude\/.*\.md$|CLAUDE\.local\.md$/);
console.log("CLAUDE_MD_FILES:" + JSON.stringify(claudeMdFiles));

// Settings files existence
const settingsFiles = [
    path.join(process.env.HOME || process.env.USERPROFILE, '.claude/settings.json'),
    path.join(process.cwd(), '.claude/settings.json'),
    path.join(process.cwd(), '.claude/settings.local.json')
];
console.log("SETTINGS_FILES:" + JSON.stringify(settingsFiles.filter(f => fs.existsSync(f))));
