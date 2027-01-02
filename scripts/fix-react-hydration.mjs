// Runs before every build. Next.js 15.5 ships its own copy of React, which has a bug that React 19.3 fixed: when a page's
// data is still arriving while React starts, React pauses on an element whose children are not there yet, and on going on
// takes the element's first child for the element itself. The page then logs error #418 and is drawn a second time
// (about 1 visit in 100). This puts React's own fix, as it stands in react-dom 19.3.1, into that copy.
//
// Next.js 16 has the newer React: after moving to it, delete this file and its line in package.json.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = new URL("../node_modules/next/dist/compiled/react-dom/cjs/react-dom-client.production.js", import.meta.url);

const START = "function replaySuspendedUnitOfWork(unitOfWork) {";
const BEFORE = `    case 5:
      resetHooksOnUnwind(next);
    default:
      unwindInterruptedWork(current, next),`;
const AFTER = `    case 5:
      resetHooksOnUnwind(next);
      var fiber = next;
      fiber === hydrationParentFiber &&
        (isHydrating
          ? (popToNextHostParent(fiber),
            5 === fiber.tag &&
              null != fiber.stateNode &&
              (nextHydratableInstance = fiber.stateNode))
          : (popToNextHostParent(fiber), (isHydrating = !0)));
    default:
      unwindInterruptedWork(current, next),`;

const code = readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");
const count = (text) => code.split(text).length - 1;

if (count(AFTER) === 1) {
  console.log("React hydration fix: already in place.");
} else if (count(START) === 1 && count(BEFORE) === 1 && code.indexOf(BEFORE) > code.indexOf(START) && code.includes("function popToNextHostParent(")) {
  writeFileSync(FILE, code.replace(BEFORE, () => AFTER));
  console.log("React hydration fix: added to Next.js's copy of React.");
} else {
  // another version of Next.js: leave its React alone, and let the build go on
  console.warn("React hydration fix: this version of Next.js has a different React, so nothing was changed. See scripts/fix-react-hydration.mjs.");
}
