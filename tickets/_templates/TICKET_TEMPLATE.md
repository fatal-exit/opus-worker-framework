# OPEN-T-XXXX: [Short Descriptive Title]

**Created by:** Opus
**Date:** YYYY-MM-DD
**Priority:** 🔴 high | 🟡 medium | 🟢 low
**Depends on:** — (or T-XXXX)
**Estimated size:** S | M | L

---

## WHAT YOU ARE BUILDING

[One clear sentence. What is the deliverable?]

## WHY THIS EXISTS

[One sentence explaining purpose and context. the worker performs measurably better when it understands intent.]

## INPUTS

[What must the worker read/understand before starting?]

- **Files to read:** `src/example.js`, `src/config.js`
- **Connects to:** [which existing module/system does this plug into?]
- **Key context:** [any non-obvious background]

## SPECIFICATION

[Detailed requirements. Numbered steps. Be explicit about everything.]

1. Create file `src/newModule.js`
2. Export a function called `exampleFunction(param1, param2)` that:
   - Does X
   - Returns Y
3. ...

## CODE STYLE

- Match the patterns in `src/existingFile.js`
- Use [naming convention] for variables
- [Any framework-specific idioms]
- Comments: one line max, explain *why* not *what*

## EXAMPLE

[Show the worker what good output looks like. Even a partial skeleton helps enormously.]

```javascript
// Example of the pattern to follow:
export function createUnit(type, x, y) {
  const unit = {
    type,
    position: { x, y },
    health: UNIT_STATS[type].maxHealth,
  };
  return unit;
}
```

## DO NOT

- Do NOT add any functions, classes, utilities, or helpers not listed in this ticket
- Do NOT rename, move, or refactor any code outside the scope of this ticket
- Do NOT change the project's file structure
- Do NOT add dependencies or imports not specified here
- [Add project-specific prohibitions here]

## DEFINITION OF DONE

- [ ] [Specific, checkable criterion]
- [ ] [Specific, checkable criterion]
- [ ] File(s) created in the correct location per project file structure
- [ ] All existing functionality still works
- [ ] Report filed to `tickets/reports/REPORT-T-XXXX.md`
