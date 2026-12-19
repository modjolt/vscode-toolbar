# VS Code, with a toolbar of buttons for any commands

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![VS Code with the toolbar mod: a row of buttons below the title bar for New File, Save, Save All, Undo, Redo, Find, Start Debugging, Run Build Task, Toggle Terminal, Split Editor and a Go to File text button; the pointer rests on Start Debugging and its name shows](images/toolbar.png)

A toolbar below the title bar of [VS Code](https://github.com/microsoft/vscode) **1.151.0**, like the one in Visual Studio, IntelliJ or Eclipse. Put a button on it for any command, with the command's own icon, one you pick, or text:

```json
"workbench.toolbar.items": [
  "workbench.action.files.save",
  "|",
  { "command": "workbench.action.debug.start", "icon": "debug-start" },
  { "command": "workbench.action.tasks.build", "icon": "tools", "title": "Build" },
  { "command": "workbench.action.quickOpen", "title": "Go to File" }
]
```

[412 people asked for this](https://github.com/microsoft/vscode/issues/41309), in a request open since January 2018 with 248 comments (counted on 2026-12-19).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-toolbar/releases/download/v1/code-oss-toolbar-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

[All downloads](https://github.com/modjolt/vscode-toolbar/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #41309](https://github.com/microsoft/vscode/issues/41309).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-toolbar/tree/4ea31beabd7824361f6fca0d1fe71e558e7057a2/toolbar and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `4ea31beabd7824361f6fca0d1fe71e558e7057a2`.

## What it does and does not do

**Buttons.** Each item is a command identifier, `|` for a separator, or an object with `command` and, if you want, `args` (passed to the command), `icon` (a [product icon](https://code.visualstudio.com/api/references/icons-in-labels#icon-listing) name such as `save`, `debug-start` or `terminal`) and `title`. Without `icon`, a button shows the command's own icon when it has one, and otherwise its title as text. The title shows when the pointer rests on a button and is read by screen readers. Buttons work with the keyboard too (Tab, then Enter or Space).

**Where.** A full-width bar right below the title bar, above the side bar and the editor. It takes 30 pixels and shows only while the list has an item. Changes to the setting apply at once. Right-click the bar for **Customize Toolbar...**, which opens the setting.

**Limits.** Buttons are always enabled: a command that can't run at the moment does nothing, as from the Command Palette. Commands of extensions work, but their icons show only when the extension registered one or you name a product icon. Only the main window has the bar. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-toolbar-app
cd vscode-toolbar-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-toolbar/main/toolbar/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Until now** extensions such as [Shortcut Menu Bar](https://marketplace.visualstudio.com/items?itemName=jerrygoyal.shortcut-menu-bar) by jerrygoyal put buttons in the editor's title area or the status bar, since an extension can't add a bar of its own.

**Tests.** The checks start VS Code's own server, open it in Chrome and press buttons with real mouse events. With five items set, a bar shows right below the title bar, as wide as the window, with the editor below it: Refresh Explorer with the command's own icon, Save with its title from the menus, a separator, Toggle Side Bar with the icon it was given, and Go to File as text. Pressing Toggle Side Bar toggles the side bar, and Go to File opens Quick Open. Adding the setting while the window is open shows the bar and moves the editor down, its button opens the Command Palette, and emptying the list removes the bar and moves the editor back. A guard checks that without the setting there is no bar. VS Code's type check and its linter (oxlint) pass, and the seven other VS Code mods' checks still pass with this one.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-19, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-19. Code: VS Code 1.151.0, mod tree `4ea31beabd7824361f6fca0d1fe71e558e7057a2`. Evidence: `toolbar/images/toolbar.png` in that tree. Checks: `buttons`, `live` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](toolbar/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
