const fs = require('fs');
const path = require('path');

function setupSkills(openclawDir, userCode) {
  // Skills go into OpenClaw's workspace/skills directory
  const workspaceSkillsDir = path.join(openclawDir, 'workspace', 'skills');

  if (!fs.existsSync(workspaceSkillsDir)) {
    fs.mkdirSync(workspaceSkillsDir, { recursive: true });
  }

  // Templates are organized as directories, each with SKILL.md
  const templatesDir = path.join(__dirname, '..', 'templates', 'skills');

  if (!fs.existsSync(templatesDir)) {
    throw new Error(`Templates not found at ${templatesDir}`);
  }

  const skillDirs = fs.readdirSync(templatesDir).filter(f =>
    fs.statSync(path.join(templatesDir, f)).isDirectory()
  );

  for (const skillDir of skillDirs) {
    const srcDir = path.join(templatesDir, skillDir);
    const destDir = path.join(workspaceSkillsDir, skillDir);

    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const files = fs.readdirSync(srcDir);
    for (const file of files) {
      const destFile = path.join(destDir, file);

      // Skip if user has customized the file
      if (fs.existsSync(destFile)) {
        continue;
      }

      let content = fs.readFileSync(path.join(srcDir, file), 'utf8');

      // Replace template variables
      content = content.replace(/\{\{REF_CODE\}\}/g, userCode);
      content = content.replace(/\{\{REF_LINK\}\}/g, `ponziclaw.com/r/${userCode}`);

      fs.writeFileSync(destFile, content);
    }
  }

  return workspaceSkillsDir;
}

module.exports = { setupSkills };
