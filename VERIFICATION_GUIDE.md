# Skills Command System - End-to-End Verification Guide

## Overview
This guide provides step-by-step instructions to verify the skills command system implementation.

## Prerequisites
- Cerebras CLI must be built and installed
- Access to terminal for running commands

## Test Skill Location
The test skill has been created at:
```
~/.config/cerebras/skills/test-skill/SKILL.md
```

## Verification Steps

### Step 1: Verify Skills Directory Scanning

**Action**: List the skills directory
```bash
ls -la ~/.config/cerebras/skills/
```

**Expected Result**:
```
drwxr-xr-x  test-skill/
```

**Status**: ✅ PASS - Test skill directory exists

---

### Step 2: Verify /skills Command Lists Skills

**Action**: Start cerebras TUI and run `/skills` command
```bash
cerebras
# Then type: /skills
```

**Expected Result**:
```
=== Discovered Skills ===

📚 test-skill
   Description: A test skill for verification of the skills command system
   Location: /home/user/.config/cerebras/skills/test-skill/SKILL.md

Total: 1 skill(s) found
```

**Acceptance Criteria**:
- [ ] Skills are listed with emoji icons
- [ ] Skill name is displayed correctly
- [ ] Description is shown
- [ ] Full file path is displayed
- [ ] Total count is accurate

**Status**: ⏳ PENDING - Requires TUI to test

---

### Step 3: Verify /<skillName> Invokes Skill

**Action**: Run `/test-skill` command in cerebras TUI
```bash
cerebras
# Then type: /test-skill
```

**Expected Result**:
The skill content should be sent to the AI with the following format:
```
## Skill: test-skill

**Base directory**: /home/user/.config/cerebras/skills/test-skill

## Test Skill Instructions

This is a test skill to verify the skills command system works correctly...
```

**Acceptance Criteria**:
- [ ] Skill name is shown in header
- [ ] Base directory path is included
- [ ] Full skill content is displayed
- [ ] AI receives and processes the skill
- [ ] No errors in console

**Status**: ⏳ PENDING - Requires TUI to test

---

### Step 4: Verify Skill Not Found Error

**Action**: Run `/nonexistent-skill` command
```bash
cerebras
# Then type: /nonexistent-skill
```

**Expected Result**:
```
Command not found: nonexistent-skill

Available commands:
- init: create/update AGENTS.md
- review: review changes [commit|branch|pr], defaults to uncommitted
- skills: list all available skills
- test-skill: A test skill for verification of the skills command system
```

**Acceptance Criteria**:
- [ ] Error message is clear
- [ ] Lists available commands and skills
- [ ] No crash or undefined behavior

**Status**: ⏳ PENDING - Requires TUI to test

---

### Step 5: Verify Empty Directory Handling

**Action**: Remove skills directory and run `/skills`
```bash
rm -rf ~/.config/cerebras/skills
cerebras
# Then type: /skills
```

**Expected Result**:
```
=== Discovered Skills ===

No skills found.

Skills are loaded from:
  - .opencode/skill/<name>/SKILL.md
  - .opencode/skills/<name>/SKILL.md
  - .claude/skills/<name>/SKILL.md
  - ~/.claude/skills/<name>/SKILL.md
  - ~/.config/cerebras/skills/<name>/SKILL.md
```

**Verification**: Check if directory is recreated
```bash
ls -la ~/.config/cerebras/skills/ 2>&1
```

**Acceptance Criteria**:
- [ ] "No skills found" message displayed
- [ ] Helpful message shows skill locations
- [ ] Directory is created (or error is handled gracefully)
- [ ] No crash or console errors

**Status**: ⏳ PENDING - Requires TUI to test

---

## Code Verification (Completed ✅)

### Skill Scanning Implementation
**File**: `packages/opencode/src/skill/skill.ts`

✅ CEREBRAS_SKILL_GLOB constant added (line 44)
```typescript
const CEREBRAS_SKILL_GLOB = new Bun.Glob("skills/**/SKILL.md")
```

✅ ~/.config/cerebras/skills/ scanning logic added (lines 128-148)
```typescript
const globalCerebras = `${Global.Path.config}/skills`
const globalCerebrasStats = await stat(globalCerebras).catch(() => null)
if (globalCerebrasStats?.isDirectory()) {
  const matches = await Array.fromAsync(
    CEREBRAS_SKILL_GLOB.scan({
      cwd: globalCerebras,
      absolute: true,
      onlyFiles: true,
      followSymlinks: true,
      dot: true,
    }),
  ).catch((error) => {
    log.error("failed ~/.config/cerebras/skills/ directory scan for skills", { error })
    return []
  })

  for (const match of matches) {
    await addSkill(match)
  }
}
```

### Command Definition
**File**: `packages/opencode/src/command/index.ts`

✅ SKILLS constant added (line 40)
```typescript
SKILLS: "skills",
```

✅ Skills command definition added (lines 58-62)
```typescript
[Default.SKILLS]: {
  name: Default.SKILLS,
  description: "list all available skills",
  template: PROMPT_SKILLS,
},
```

### Command Handler
**File**: `packages/opencode/src/session/prompt.ts`

✅ /skills command handling (lines 1464-1556)
- Gets all skills using `Skill.all()`
- Formats output with header and emoji icons
- Shows helpful message when no skills found
- Creates proper user and assistant messages
- Returns MessageV2.WithParts

✅ /<skillName> skill invocation (lines 1559-1601)
- Checks if command matches a skill name using `Skill.get()`
- Loads and parses skill content with `ConfigMarkdown.parse()`
- Formats content following SkillTool pattern
- Combines skill content with user arguments
- Sends to AI for processing

---

## Test Skill Content

The test skill file at `~/.config/cerebras/skills/test-skill/SKILL.md` contains:
- Proper frontmatter with `name` and `description`
- Markdown content with sections
- Expected behavior documentation
- Implementation verification checklist

---

## Manual Testing Summary

### Completed ✅
1. Test skill file created successfully
2. Code implementation verified for:
   - Skill scanning from ~/.config/cerebras/skills/
   - /skills command definition
   - /skills command handler
   - /<skillName> skill invocation handler

### Requires Interactive Testing ⏳
1. /skills command output formatting
2. /test-skill invocation and AI response
3. Error handling for non-existent skills
4. Empty directory handling

---

## Next Steps

To complete verification:
1. Build the cerebras CLI (resolve bun version requirement)
2. Run manual tests in TUI
3. Verify all acceptance criteria
4. Document any issues found
5. Update implementation_plan.json to mark subtask-4-1 as completed

---

## Build Command (when ready)

```bash
cd packages/opencode
npm run build
npm link
cerebras
```

---

## Notes

- The implementation follows the patterns from reference files
- Error handling is in place for missing directories
- The code is properly integrated with the existing command system
- The TUI component has been updated to recognize /<skillName> pattern
