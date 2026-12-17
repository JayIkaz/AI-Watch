"""Release checks and release notes, driven by CHANGELOG.md.

  python3 scripts/release.py check origin/main   pull request: is the version change valid?
  python3 scripts/release.py pending             main: versions not tagged yet, as "version commit"
  python3 scripts/release.py notes 1.4.0         one version's notes, for the GitHub release

The version is read from package.json, or from a VERSION file if there is none.
"""
import datetime
import json
import os
import re
import subprocess
import sys

CHANGELOG = "CHANGELOG.md"
SOURCE = "package.json" if os.path.exists("package.json") else "VERSION"
FIXES = {"Fixed", "Security"}
FEATURES = {"Added", "Changed", "Deprecated", "Removed"}
HEADING = re.compile(r"^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})( \[YANKED\])?[ \t]*$", re.M)


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout.strip()


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def parse(text):
    """'1.4.0' -> (1, 4, 0)"""
    text = text.strip()
    if not re.fullmatch(r"(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}", text):
        sys.exit(f"'{text}' is not a MAJOR.MINOR.PATCH version")
    return tuple(int(n) for n in text.split("."))


def version_in(text):
    return parse(json.loads(text)["version"] if SOURCE == "package.json" else text)


def show(version):
    return ".".join(map(str, version))


def sections():
    """Every released version in the changelog: {version: (date, yanked, notes)}, newest first."""
    text = read(CHANGELOG)
    found = {}
    for match in HEADING.finditer(text):
        rest = text[match.end():]
        end = re.search(r"^(## |\[[^\]]+\]: )", rest, re.M)
        notes = rest[: end.start()] if end else rest
        found[parse(match.group(1))] = (match.group(2), bool(match.group(3)), notes.strip())
    return found


def tags():
    return {parse(t[1:]) for t in git("tag", "--list", "v*").split() if re.fullmatch(r"v\d+\.\d+\.\d+", t)}


def check(base):
    new = version_in(read(SOURCE))
    shown = subprocess.run(["git", "show", f"{base}:{SOURCE}"], capture_output=True, text=True)
    old = version_in(shown.stdout) if shown.returncode == 0 else None
    released = tags()

    if released and new == old:
        print(f"Version unchanged ({show(new)}): nothing will be released.")
        return

    errors = []
    steps = {}
    if released and old:
        major, minor, patch = old
        steps = {(major, minor, patch + 1): "patch", (major, minor + 1, 0): "minor", (major + 1, 0, 0): "major"}
        if new not in steps:
            errors.append(f"{show(old)} can only become {', '.join(show(s) for s in steps)}, not {show(new)}.")
    if new in released:
        errors.append(f"v{show(new)} is already tagged. A released version is never reused.")

    found = sections()
    if new not in found:
        errors.append(f"{CHANGELOG} needs a section headed exactly '## [{show(new)}] - YYYY-MM-DD'.")
    else:
        date, _, notes = found[new]
        try:
            datetime.date.fromisoformat(date)
        except ValueError:
            errors.append(f"{date} is not a real date.")
        if next(iter(found)) != new:
            errors.append(f"{show(new)} must be the newest version in {CHANGELOG}.")
        groups = set(re.findall(r"^### (.+?)\s*$", notes, re.M))
        if not groups or not re.search(r"^[-*] ", notes, re.M):
            errors.append("The notes need at least one entry under a heading such as '### Fixed'.")
        if groups - FIXES - FEATURES:
            errors.append(f"Unknown heading: {', '.join(sorted(groups - FIXES - FEATURES))}. Use {', '.join(sorted(FIXES | FEATURES))}.")
        step = steps.get(new)
        if step == "patch" and groups & FEATURES:
            errors.append(f"A patch is fixes only, but the notes list {', '.join(sorted(groups & FEATURES))}. Release a minor.")
        if step == "minor" and groups and not groups & FEATURES:
            errors.append("The notes list fixes only. Release a patch.")
        if step in ("patch", "minor") and new[0] > 0 and "**Breaking:**" in notes:
            errors.append("The notes include a breaking change. Release a major.")

    if errors and not released:
        errors.append("No version tags found, so this was checked as a first release. If tags exist, run: git fetch --tags")
    if errors:
        sys.exit("Release check failed:\n- " + "\n- ".join(errors))
    print(f"{show(new)} is ready to release.")


def pending():
    current, released, found = version_in(read(SOURCE)), tags(), sections()
    if current not in found:
        sys.exit(f"{CHANGELOG} has no section for {show(current)}.")
    if released:
        due = [v for v in found if max(released) < v <= current and not found[v][1]]
    else:
        due = [current]  # first release: do not tag older history
    for version in sorted(due):
        # The commit that added the version's notes, not whichever came last.
        commits = git("log", "--format=%H", "--reverse", f"-S## [{show(version)}] - ", "--", CHANGELOG).split()
        if not commits:
            sys.exit(f"No commit adds the {show(version)} notes. Commit {CHANGELOG} first.")
        print(show(version), commits[0])


def notes(version):
    found = sections()
    if parse(version) not in found:
        sys.exit(f"{CHANGELOG} has no section for {version}.")
    # GitHub releases keep single line breaks, so join wrapped lines back together.
    out = []
    for line in found[parse(version)][2].split("\n"):
        text = line.strip()
        starts = not text or re.match(r"([-*] |#|\||\d+\. )", text)
        if out and out[-1] and not starts and not out[-1].startswith("#"):
            out[-1] += " " + text
        else:
            out.append(line.rstrip())
    print("\n".join(out))


if __name__ == "__main__":
    commands = {"check": (check, 1), "pending": (pending, 0), "notes": (notes, 1)}
    name, args = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    if name not in commands or len(args) != commands[name][1]:
        sys.exit(__doc__)
    commands[name][0](*args)
