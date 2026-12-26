# Helios Writer

A free writing app for research, essays, and blogs. Write in Markdown, cite your
sources, check your reasoning, and publish your posts.

Helios Writer is a modified version of [Zettlr](https://github.com/Zettlr/Zettlr).
It is **not an official Zettlr release**.

![A chapter with citations and its reference list](/resources/screenshots/writing.png)

New here? Start with [Install](#install) and [Getting started](#getting-started).

| [From Zettlr](#writing-with-zettlrs-features) | [Added in Helios Writer](#added-in-helios-writer) |
| --- | --- |
| Citations from Zotero and other tools | [Logic and fallacy checker](#check-your-arguments) |
| Tables, formulas, diagrams, and footnotes | [Deep check and argument maps](#deep-check-and-argument-maps) |
| Export to Word, PDF, HTML, and more | [Blog posts](#write-a-blog-post) |
| Search across all of your files | [Publish button](#publish) |
| Linked notes, split view, and dark mode | [Photos that you can resize](#add-and-resize-photos) |
| | [Font menus](#choose-your-fonts) |

## Install

Download the file for your computer from the
[Releases page](https://github.com/mrlessegers/zettlr-logic/releases/latest):

| Computer | File |
| --- | --- |
| Mac with an Apple chip (M1 or newer) | `helios-writer-mac-arm64.dmg` |
| Mac with an Intel chip | `helios-writer-mac-x64.dmg` |
| Windows | `helios-writer-windows-x64.exe` |

**Mac:** Open the file and drag Helios Writer to Applications. macOS blocks the first
start, because the app is not signed with a paid certificate. Go to System
Settings → Privacy & Security, and click **Open Anyway**.

**Windows:** Run the file. If a blue warning appears, click **More info**, then
**Run anyway**.

When a new version is out, the app tells you and can download it. You can also
check by hand with Help → Check for updates.

**If you used an earlier version of this app**, which was called Zettlr, the new
one copies your settings when you first start it. Your writing stays where it is.
If you saved a Claude API key, enter it again. Afterwards you can delete the old
app. An official Zettlr can stay installed next to this one.

Then follow [Getting started](#getting-started).

## Getting started

The numbers in the pictures match the steps. The pictures were taken on Linux, so
the window looks a little different on a Mac or on Windows. The buttons are the same.

### 1. Go through the setup

The first time you open the app, it asks about your language, colors, and citations.
You can change all of this later. On the page **Writing Markdown**, choose
**Activate Autosave** if you want the app to save your work for you.

<img src="/resources/screenshots/start-setup.png" alt="The setup page with Activate Autosave" width="500">

Afterwards the app opens a short tutorial. You can read it now, or go on with the
next step. To see it again, choose Help → Open tutorial.

### 2. Open a workspace

A workspace is a normal folder on your computer, for example the one with your
thesis or your Obsidian vault. The app shows the files in it, and does not move them.

1. Click the folder icon, **Open workspace…**, in the toolbar.

   ![The folder icon in the toolbar](/resources/screenshots/start-open.png)

2. Choose your folder. If you do not have one yet, create it in the same window.
3. The folder appears on the left, under **Workspaces**. Click it to see its files.
4. Click a file to open it.

   ![An open workspace with its files on the left](/resources/screenshots/start-workspace.png)

You can open more than one workspace, and the app remembers them. If you no longer
need the tutorial, first close its tabs with the **×**. Then right-click its folder
and choose **Close workspace**. This does not delete any files.

### 3. Create a file

1. Click the folder where the file should go.
2. Click the plus icon, **New file…**, in the toolbar.

   ![The folder on the left, and the plus icon in the toolbar](/resources/screenshots/start-new-file.png)

3. The app suggests a number as the name. Type your own, such as
   `Literature review`, and save. The ending `.md` is added for you.

The new file opens in its own tab, and appears in the list on the left. Here it
already has some text:

![The new file in the list and in its tab](/resources/screenshots/start-write.png)

### 4. Write and format your text

Click into the page and type. A few signs format your text while you write:

| Type this | To get |
| --- | --- |
| `# Title` | A large heading. Use `##` and `###` for smaller ones |
| `**bold**` | **bold** |
| `_italic_` | _italic_ |
| `- item` | A list |
| `1. item` | A numbered list |
| `> text` | A block quote |

The signs disappear when your cursor is somewhere else. You can also select some
text and use the small toolbar that appears:

![The small toolbar below a selected word](/resources/screenshots/start-format.png)

### 5. Save your work

With autosave on, there is nothing to do. Otherwise press `Cmd+S` on a Mac, or
`Ctrl+S` on Windows. A `*` before the name in the tab means that there are changes
that are not saved yet. You can switch autosave on in Preferences → General.

### 6. Add folders

1. Right-click your workspace, or a folder in it.
2. Choose **New directory…**.

   ![The right-click menu of a folder with New directory](/resources/screenshots/start-new-folder.png)

3. Type a name and press Enter.

   ![The field for the name of the new folder](/resources/screenshots/start-name-folder.png)

The same menu renames and deletes folders. Right-click a file to rename, duplicate,
or delete it.

Next, you can [cite your sources](#cite-your-sources),
[check your arguments](#check-your-arguments), or
[export to Word](#export-to-word-and-other-formats).

## Writing with Zettlr's features

Everything in this section was made by the Zettlr team. Their
[documentation](https://docs.zettlr.com/) explains it in full, and also applies to
Helios Writer.

### Cite your sources

Export your library from Zotero, JabRef, or another tool as CSL JSON or BibTeX, and
choose that file in Preferences → Citations. Then type `@` to pick a source. The
citation appears in the text, and the sidebar lists your references, as in the
picture at the top.

### Tables, formulas, and diagrams

Your files stay plain Markdown, but the app shows them the way they will look:
tables, LaTeX formulas, Mermaid diagrams, task lists, images, and footnotes.

![A formula, a table, and a diagram in the editor](/resources/screenshots/elements.png)

### Export to Word and other formats

Click the export button in the toolbar and choose a format, such as Word, HTML, or
PDF. Word files include your citations and the list of references. **Simple PDF**
works right away, and **XeLaTeX PDF** needs
[LaTeX](https://www.latex-project.org/get/) on your computer.

![The export window with Word selected](/resources/screenshots/export.png)

### Search all of your files

Click the magnifying glass at the top left to search every file in your open
folders.

![Search results for one word in several files](/resources/screenshots/search.png)

### Connect your notes

Write `[[` to link to another note, and use `#tags` to group them. You can open two
files side by side, and switch to dark mode in the View menu.

![Two linked notes side by side in dark mode](/resources/screenshots/split-dark.png)

Zettlr also gives you snippets, writing targets and statistics, a Pomodoro timer,
custom themes, projects that join many files into one, and a translated interface.

## Added in Helios Writer

The features in this section are not part of Zettlr.

### Check your arguments

There are two checks. You can use either one, or both:

| | Marks while you write | **Logic: Check** |
| --- | --- | --- |
| What it does | Underlines wording that often signals a problem | Reads whole arguments and looks for gaps |
| When it runs | On its own | Only when you start it |
| What it needs | Nothing, it works offline | An AI model, [set up once](#deep-check-and-argument-maps) |

To use the marks while you write:

1. Write in English as usual. Wording such as "everyone knows", or a correlation
   presented as a cause, gets an underline after about a second.
2. Point at the underlined passage to read what may be wrong.
3. Rewrite the sentence, add a source, or click **Dismiss** if it is fine as it is.
   **Turn off this check** stops that kind of mark everywhere.

![The checker explains a marked sentence](/resources/screenshots/logic-checker.png)

These marks come from 12 fixed rules, which match phrases and do not understand your
argument. Treat each one as a question, not as proof of an error. Block quotes are
skipped. To switch the marks off, or to turn single rules on again, go to
Preferences → Spellchecking → Logic and fallacies.

### Deep check and argument maps

**Set it up once.** The free choice runs on your computer, so your text stays there:

1. Install [Ollama](https://ollama.com/download) and open it.
2. Download a model. For example, enter `ollama pull qwen3.5:4b` in a terminal.
   Larger models find more, but need more memory.
3. In Helios Writer, go to Preferences → Spellchecking → Logic and fallacies, and
   choose your model under **Ollama model**. Without a choice, Helios Writer uses the
   newest one.

You can choose Claude there instead. This needs a paid API key, and sends the text
you check to Anthropic.

**Check your logic:**

1. Open Ollama and your document.
2. Click anywhere in the section you want to check, or select a passage.
3. Click **Logic: Check** in the bar at the bottom of the window. You can also
   right-click the text and choose **Logic**.

   ![A selected passage, and Logic: Check in the bar at the bottom](/resources/screenshots/logic-select.png)

   The same menu after a right-click:

   ![The right-click menu with Logic open](/resources/screenshots/logic-right-click.png)

4. Choose **Check logic of selection**, **Check logic of this section**, or
   **Check logic of whole document**. A section starts at the heading above your
   cursor and includes its subheadings. Start with one section, because a whole
   document can take several minutes.

   ![The menu with the three ways to check](/resources/screenshots/logic-menu.png)

5. Wait while the bar says "Logic: working …". You can keep writing. To cancel,
   click it and choose **Stop**.

   ![The bar while the check runs, with Stop above it](/resources/screenshots/logic-working.png)

The numbers in the pictures match the steps. On a Mac, the menus look a little
different, but have the same items.

**Read the results.** The bar shows how many problems were found, and a list opens
below your text. The passages are also underlined, so you can point at one to read
about it. Each result names the problem, explains it, and suggests a fix after the
arrow (→):

![Two results, with the first one explained below the text](/resources/screenshots/logic-results.png)

| Result | What to ask yourself |
| --- | --- |
| **Fallacy** | Is this a known error in reasoning, such as a false dilemma? |
| **Conclusion does not follow** | Do my reasons really lead to this conclusion? |
| **Missing premise** | Which step or assumption have I left unsaid? |
| **Contradiction** | Do I say the opposite somewhere else? |
| **Unsupported claim** | Which source or evidence can I add? |
| **Overclaim** | Is my wording stronger than my evidence? |

Orange underlines are the more serious ones. If you agree, revise the passage and
check it again, which replaces the old results for that part. If you disagree, click
**Dismiss**. AI models miss problems and raise false alarms, small ones especially,
so the decision is yours.

**Map your arguments.** Click **Logic: Check** and choose one of the **Map arguments**
items. Helios Writer saves a new note next to your document and opens it. It contains an
outline and a diagram of claims, reasons, evidence, objections, and gaps. Obsidian
can show it too.

![An argument map](/resources/screenshots/argument-map.png)

**If it does not work:** the message appears in the same place, after "Logic: ⚠".

| Message or problem | What to do |
| --- | --- |
| Could not reach Ollama | Open the Ollama app and try again |
| Ollama has no model yet | Do step 2 of the setup |
| Ollama does not have the model … | Choose another model in the preferences |
| The model gave no usable answer | Try again, check a shorter passage, or use a larger model |
| No argument found in this text | Choose a passage that makes a claim and gives reasons |
| The "selection" items are gray | Select some text first |
| **Logic: Check** is missing | Open a Markdown document, and tick Preferences → Editor → Status bar → **Show status bar** |
| The list of results is closed | Click the counts at the right end of the same bar |

### Add and resize photos

1. Click the image button in the toolbar and choose one or more photos. You can
   also paste them, or drag them into the text.
2. Choose their size in the text. If a photo is very large, you can also make the
   file smaller.
3. Click **Insert**.

<img src="/resources/screenshots/insert-photo.png" alt="The window for a new photo, with its folder and size" width="500">

The app saves a copy, so your original photo is not changed. For a
[blog](#write-a-blog-post), it goes to `assets/img`, without hidden details such as
the place where the photo was taken. For any other document, it goes to a folder
named `zettlr.img` next to the document, unless you set another folder in the
preferences.

To resize a photo later, drag its bottom right corner, or right-click it and
choose **Image size**.

![Dragging the corner of a photo to resize it](/resources/screenshots/resize-photo.png)

iPhone photos in the HEIC format are converted to JPEG on a Mac. On Windows, save
them as JPEG first.

### Set up publishing

Skip this if you only write on your computer. Publishing needs a folder that is
connected to a GitHub repository, and Git signed in to GitHub:

1. Install Git. On a Mac, enter `git --version` in Terminal and accept the
   installation. On Windows, install [Git for Windows](https://git-scm.com/download/win).
2. Install [GitHub CLI](https://cli.github.com). Enter `gh auth login` in a
   terminal and follow the steps, then enter `gh auth setup-git`. Signing in to
   GitHub Desktop is not enough.
3. Tell Git your name and email, if you have not used it before:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```

4. Clone your repository, for example with
   [GitHub Desktop](https://desktop.github.com), and open its folder in Helios Writer.
5. Restart Helios Writer if it was open while you installed Git.

### Write a blog post

This works with [Jekyll](https://jekyllrb.com) blogs, whose folder contains
`_config.yml` and `_posts`.

![The form for the details of a blog post](/resources/screenshots/blog-post.png)

1. Click the pencil icon in the toolbar, or choose File → New file… → Blog post….
2. Fill in the title, date, categories, and thumbnail. There are optional fields
   for a Filipino title and caption, which your blog's theme must support.
3. Click **Create draft**. The draft is saved in `_drafts`, so it is not on your
   website yet.

With a post open, the same icon changes its details. If your blog has a template
at `_templates/new-post.md`, new posts use it.

### Publish

Open the document and click **Publish** in the toolbar.

![The Publish window for a draft](/resources/screenshots/publish.png)

| Button | What it does |
| --- | --- |
| **Publish post** | Moves a draft to `_posts` and puts it on your website |
| **Publish changes** | Updates a post or page that is already public |
| **Save draft to GitHub, not public** | Backs up a draft without publishing it |
| **Send to GitHub** | Sends any other document that is not part of a blog |
| **Get newest version from GitHub** | Brings in changes from your other devices |

- Helios Writer sends the open document and the images it uses. Other changed files stay
  on your computer, unless you tick them.
- A draft gets today's date when you publish it, unless you untick this.
- If the same lines were changed on GitHub, Helios Writer stops and overwrites nothing.
- "Not public" means not on your website. If your repository is public, everyone
  can read its drafts on GitHub.

**If it does not work:** your text is still saved on your computer, and Helios Writer says
what to do. The most common cause is the sign-in, so repeat step 2 of
[Set up publishing](#set-up-publishing).

### Choose your fonts

Go to Preferences → Appearance → Editor fonts. This only changes how the editor
looks, not your Word or PDF files.

![Menus for the text and heading fonts](/resources/screenshots/fonts.png)

***

## Credits and license

This app is a modified version of [Zettlr](https://github.com/Zettlr/Zettlr),
created by [Hendrik Erz](https://www.hendrik-erz.de/) and its many contributors.
Nearly everything in it is their work. If the app helps you, please consider
[supporting Zettlr](https://www.patreon.com/zettlr).

The [credits](CREDITS.md) name everyone else whose work is included, and list what
was changed. The app is free software under the [GNU GPL v3](LICENSE).

If something does not work in this app, please
[report it here](https://github.com/mrlessegers/zettlr-logic/issues) and not to
the makers of Zettlr.

***

*The rest of this page comes from the original Zettlr README, for people who want
to work on the code.*

## Building from Source

You can compile the app for yourself, if you prefer. To do so, refer to our
development guide below to ensure you have all required dependencies installed.
Then, you can build the app for your computer using the command `yarn package`.

## Contributing

As an Open Source application, Zettlr always welcomes contributions from the
community. **You do not need to know how to write code to help!** A full
overview over all the areas where you can help can be found in our
[contributing guide](./CONTRIBUTING.md). In the following, we introduce you to
setting up the Zettlr source code locally.

### Getting Started

Zettlr is an [Electron](https://www.electronjs.org/)-based app. To start
developing, you'll need to have the following installed on your computer:

1. [NodeJS](https://nodejs.org/). Make sure it's at least Node 22 (`lts/jod`).
   To test what version you have, run `node -v`.
2. [Yarn](https://yarnpkg.com/en/). This is the package manager for the project,
   as we do not commit `package-lock.json`-files and many commands require yarn.
   You can install this globally using `npm install -g yarn` or Homebrew, if you
   are on macOS.
3. On Windows, we recommend to
   [install the Windows Subsystem for Linux (WSL)](https://learn.microsoft.com/en-us/windows/wsl/install),
   which will make many of the next steps easier.
4. A few command-line utilities that various scripts require for running the
   development builds:
    * [`cURL`](https://curl.se/download.html) (required by the Pandoc download
      script)
    * `unzip` (required by the Pandoc download script)
    * [`jq`](https://jqlang.github.io/jq/) (required by the i18n script)
5. An appropriate build toolchain for your operating system, since Zettlr
   requires a few native C++-modules that must be compiled before running the
   app:
    * **macOS**: On macOS, installing the XCode command-line tools via
      `xcode-select --install` suffices
    * **Windows**: On Windows, you'll need the
      [free Visual Studio development tools](https://visualstudio.microsoft.com/free-developer-offers/)
      that include the required tools
    * **Linux**: On Linux, there are a variety of compatible toolchains
      available, sometimes they are already preinstalled. Refer to your
      distribution's manual for more information.

Then, simply clone the repository and install the dependencies on your local
computer:

```bash
git clone https://github.com/Zettlr/Zettlr.git
cd Zettlr
yarn install --immutable
```

> [!CAUTION]
> Ensure you run `yarn install` with the `--immutable` flag. This ensures that
> yarn will stick to the versions as listed in the `yarn.lock` and not attempt
> to update them. This can prevent supply-chain attacks that could infect your
> computer.

During development, hot module reloading (HMR) is active so that you can edit
the renderer's code easily and hit `F5` after the changes have been compiled by
`electron-forge`. You can keep the developer tools open to see when HMR has
finished loading your changes.

### Tech Stack

Zettlr relies on three tech stacks: Electron, Node.js, and Vue for the frontend.
In order to provide code, you should have basic familiarity with the following
topics and/or manuals (ordered by descending importance):

* [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
  (especially asynchronous code) and
  [TypeScript](https://www.typescriptlang.org/docs/)
* [Node.js](https://nodejs.org/api/)
* [Electron](https://www.electronjs.org/docs)
* [Vue.js 3.x](https://vuejs.org/guide/introduction.html) and
  [Pinia](https://pinia.vuejs.org/)
* [CodeMirror 6.x](https://codemirror.net/docs/)
* [ESLint](https://eslint.org/)
* [Webpack 5.x](https://webpack.js.org/concepts/)
* [Electron forge](https://www.electronforge.io/)
* [Electron builder](https://www.electron.build/)

### Debugging

Zettlr offers full debugging-support within VS Code, powered by configurations
in `.vscode/launch.json`. You can start a debugging session directly from the
debugging sidebar. You can debug either the main process or attach the debugger
to an individual renderer process.

> [!TIP]
> To learn more about debugging in VS Code,
> [read the official guide](https://code.visualstudio.com/docs/debugtest/debugging).

### Architecture Overview

As an Electron-app, Zettlr inherits its distinction into one main process and
several renderer processes, the latter of which correspond to the individual
windows. On top of this, Zettlr implements a relatively classical
server/single-page-application pattern. Here, the main process functions as a
server that orchestrates the application windows (think of each as its own,
individual, SPA) and enables a bridge between them and the operating system.

All main process code resides in the `source/app` directory, which includes
three parts:

1. The `lifecycle.ts` module that performs pre-boot environment checks and
   facilitates start and shutdown of the app.
2. The `app-service-container.ts` file which includes the primary application
   service container.
3. The various service providers in the folder `service-providers`, which are
   all classes implemented as singletons.

During boot, the lifecycle module will perform an environment check and then
continue to load the application service container, which in turn loads all the
service provider singletons. Those will remain active and running throughout the
lifetime of the app. They serve requests from the renderer processes
(implemented via Electron's IPC module) and monitor the operating system, e.g.,
for theme or file changes.

The individual renderer processes, or windows, are managed by the
`WindowManager`, which is a service provider. Upon request, it will instantiate
a new `BrowserWindow` and load the correct entry point for the SPA that serves
as the corresponding window.

The renderers are fully functional SPAs with three notable differences compared
to normal SPAs:

1. Instead of communicating with an API using `fetch`, they communicate with the
   main process via the IPC module. This works essentially akin to websockets,
   except we do not have to instantiate a connection first.
2. The IPC communication is injected into every window using the same preload
   script (`source/common/modules/preload`).
3. They are implemented in a more desktop-oriented way with Vue modules that are
   ordered according to desktop design principles, rather than website layouts.

### Development Commands

This section lists all available commands that you can use during application
development. These are defined within the `package.json` and can be run from the
command line by prefixing them with `yarn`. Run them from within the base
directory of the repository.

#### `start`

Use this command to carefree test any changes you make to the application. This
command will start the application, but will provide a custom configuration and
a custom directory. Thus, it will not touch any files that a regular Zettlr
installation will use.

> [!CAUTION]
> **The first time you start this command**, pass the `--clean`-flag to copy a
> bunch of test-files to your `./resources`-directory, create a
> `test-config.yml` in your project root, and start the application with this
> clean configuration. Then, you can adapt the `test-config.yml` to your liking
> (so that certain settings which you would otherwise *always* set will be
> pre-set without you having to open the preferences).

Whenever you want to reset the test directory to its initial state (or you
removed the directory, or cloned the whole project anew), pass the flag
`--clean` to the command in order to create or reset the directory.
**This is also necessary if you changed something in `test-config.yml`**.

If you want to prevent a config-file from being created (e.g., to simulate the
first start experience), pass the flag `--no-config` to this command.

You can pass additional [command-line switches](#command-line-switches) such as
`--clear-cache` as well. They will be passed to the child process.

Additionally, have a look at our
[full development documentation](https://docs.zettlr.com/en/getting-started/get-involved/).

#### `package`

Packages the application, but not bundle it into an installer. Without any
suffix, this command will package the application for your current platform and
architecture. To create specific packages (may require running on the
corresponding platform), the following suffixes are available:

- `package:mac-x64` (Intel-based Macs)
- `package:mac-arm` (Apple Silicon-based Macs)
- `package:win-x64` (Intel-based Windows)
- `package:linux-x64` (Intel-based Linux)
- `package:linux-arm` (ARM-based Linux)

The resulting application packages are stored in `./out`.

> [!IMPORTANT]
> This command will skip typechecking to speed up builds, so we recommend
> running `lint` before packaging to ensure that there are no errors.

#### `release:{platform-arch}`

Packages the application and then bundles it into an installer for the
corresponding platform and architecture. To create such a bundle (may require
running on the corresponding platform), one of the following values for
`{platform-arch}` is required:

- `release:mac-x64` (Intel-based Macs)
- `release:mac-arm` (Apple Silicon-based Macs)
- `release:win-x64` (Intel-based Windows)
- `release:linux-x64` (Intel-based Linux)
- `release:linux-arm` (ARM-based Linux)

The resulting setup bundles are stored in `./release`.

> [!NOTE]
> While you can `package` directly for your platform without any suffix, you
> need to specify the platform and architecture when creating a release bundle,
> since electron-builder would otherwise include the development-dependencies in
> the `app.asar`, resulting in a bloated application.

#### `csl:refresh`

This downloads the [Citation Style Language](https://citationstyles.org/) (CSL)
files with which the application is shipped, and places them in the
`static/csl-locales`- and `static/csl-styles`-directories respectively.

> [!NOTE]
> This command is intended for an automated workflow that runs from time to time
> on the repository to perform this action.
> **Do not commit updated files to the repository**. Instead, the updated files
> will be downloaded whenever you `git fetch`.

#### `lint`

Runs both `lint:code` and `lint:types` in one go. This ensures that any code you
add conforms to stylistic rules and can run without obvious errors. Make sure to
run this command prior to submitting a Pull Request.

> [!NOTE]
> This command will run automatically on each Pull Request to check your code
> for inconsistencies.

#### `lint:code`

Runs [ESLint](https://eslint.org/) over the codebase. Apps such as
[Visual Studio Code](https://code.visualstudio.com/) will automatically run
ESLint in the background on your open files. This command runs it across the
entire code base.

> [!TIP]
> Usually, you will want to run the `lint` command instead.

#### `lint:types`

Runs TypeScript's type checker via
[`vue-tsc`](https://www.npmjs.com/package/vue-tsc) over the codebase. Apps such
as [Visual Studio Code](https://code.visualstudio.com/) will automatically check
types for your open files in the background. This command checks the entire code
base.

> [!TIP]
> Usually, you will want to run the `lint` command instead.

#### `lint:po`

This command ensures all translation files in the directory `static/lang` can be
parsed by the app. It does so by parsing them with the `gettext` parser that
ships with Zettlr. This command does not require the `gettext` system itself to
be installed on the machine, as it only uses the Node module.

> [!NOTE]
> This command will run automatically on pull requests that touch `*.po`-files.

#### `shortcut:install`

Creates a `.desktop`-file into your applications which enables you to quickly
start an app that you have compiled from source. This requires Linux. To use new
changes, simple sync the repository, run `package` again, and you're good to go.

> [!WARNING]
> We provide this command as a convenience. Unless you know what you are doing,
> you should not run code directly compiled from the HEAD commit of the develop
> branch. This command *can* be useful, however, in a few instances where you
> know what may go wrong and can take appropriate precautions.

#### `shortcut:uninstall`

Removes the `.desktop`-file created by `shortcut:install`.

> [!NOTE]
> You don't have to uninstall and reinstall the shortcut whenever you compile
> the binary anew. Just make sure that Zettlr is closed before you recompile it.
> You should only have to reinstall the shortcut if the template (in
> `scripts/assets/zettlr-dev.desktop`) has changed.

#### `test`

This runs the unit tests in the directory `./test`. Make sure to run this
command prior to submitting a Pull Request, as this will be run every time you
commit to the PR, and this way you can make sure that your changes don't break
any tests, making the whole PR-process easier.

#### `test-gui`

See `start`.

> [!IMPORTANT]
> This command is deprecated and only an alias for `start`. Use `start` instead.

### Build Flags

The build process of Zettlr supports build flags that you can use to hardwire
certain behaviors into the final binary. These usually come as environment
variables. If they are present, Zettlr will produce a different binary.

#### `ZETTLR_DISABLE_UPDATE_CHECK`

If this environment variable is present during build, this will cause the
resulting binary to have its built-in update-checking mechanism disabled. This
is useful if you are repackaging the app for distribution through a package
manager. The build script will emit a warning that the binary will not have
update checks enabled.

To disable the update check at build time, simply make sure that this
environment variable is present. The build script only checks for its presence,
not the actual value. To ensure you are including the update check mechanism,
make sure this environment variable is *not* set, e.g., by running
`unset ZETTLR_DISABLE_UPDATE_CHECK` before running the build script.

> [!CAUTION]
> By creating and distributing a version of Zettlr with update checks disabled,
> you are responsible for ensuring that users will receive updates for Zettlr
> through a different mechanism. You acknowledge that you are responsible for
> ensuring that your update mechanism works reliably at all times. If – for any
> reasons – your update mechanism is disrupted – even temporarily – and Zettlr
> users cannot receive new updates, you are **required** to immediately notify
> us of this by opening a GitHub Issue, via Discord, or via Email.
> **Failure to comply with these added requirements will result in our immediate termination of the implicit consent for you to distribute modified Zettlr versions.**
> If we receive notice of a version of Zettlr being publicly distributed without
> a working update mechanism and you fail to communicate this directly to us, we
> will immediately warn users publicly about your Zettlr package and withdraw
> our implicit consent for you to distribute Zettlr. Thus, you will forfeit your
> allowance to distribute Zettlr indefinitely. In short: Only use this build
> flag if you know *exactly* what you're doing, and, if something goes wrong,
> communicate proactively. Then, all is good.

#### `BUNDLE_PANDOC`

If this environment variable is present during build, this will cause the build
script to **not** bundle the correct Pandoc binary into the final application
bundle. This is useful if you are repackaging the app for distribution through a
package manager and ensure that Pandoc gets installed as a dependency of Zettlr.
The build script will emit a warning that the binary will not be bundled with
Pandoc.

To disable bundling of Pandoc, you need to set the environment variable to `0`,
e.g.: `export BUNDLE_PANDOC=0`. This will cause the build script to neither
download nor bundle Pandoc. (This also absolves your build environment from the
specific requirements for the Pandoc download script identified above.)

> [!CAUTION]
> Zettlr users expect Pandoc to be present, since otherwise they will not be
> able to import or export files. Every version of Zettlr that is publicly
> distributed must therefore either come bundled with Pandoc, or ensure through
> another mechanism that Pandoc is installed on the computer. If you use this
> build flag while repackaging the app and distribute it via some package
> manager, you are **required** to ensure that Pandoc will be installed
> alongside Zettlr via some other means (e.g., by marking Pandoc as a dependency
> of Zettlr). We do not want users to start complaining that some Zettlr version
> has non-functioning exports or imports.
> **Failure to comply with these added requirements will result in our immediate termination of the implicit consent for you to distribute modified Zettlr versions.**
> Thus, you will forfeit your allowance to distribute Zettlr indefinitely. In
> short: Only use this build flag if you know *exactly* what you're doing. Then,
> all is good.

### Directory Structure

Zettlr is a mature app that has amassed hundreds of directories over the course
of its development. Since it is hard to contribute to an application without any
guidance, we have compiled a short description of the directories with how they
interrelate.

<!-- File tree generated with `tree -d -L 4 -I node_modules .` in root -->

```
.
├── out                                   # Contains packaged apps (without the installer)
├── release                               # Contains packaged apps with the installer
├── resources                             # Resources for the app
│   ├── icons                             # Icons for the app in various sizes
│   ├── liquid-glass                      # The macOS Liquid Glass icon
│   ├── NSIS                              # NSIS installer pictures
│   ├── screenshots                       # The screenshots you can see in this file
├── scripts                               # Various scripts; should be called via `yarn`
├── source                                # Contains all source files
│   ├── app                               # Main process code
│   │   └── service-providers             # Service providers (singletons)
│   │       ├── appearance                # Appearance-related functionality
│   │       ├── assets                    # Assets (export profiles, custom CSS, etc.)
│   │       ├── citeproc                  # Citation management
│   │       ├── commands                  # Various commands that the user can execute
│   │       ├── config                    # The main configuration
│   │       ├── css                       # Custom CSS provider
│   │       ├── dictionary                # Hunspell provider
│   │       ├── documents                 # Main document editing hub
│   │       ├── fsal                      # File-System Abstraction Layer
│   │       ├── links                     # Zettelkasten-Link and interlinking management
│   │       ├── log                       # Logging
│   │       ├── long-running-tasks        # Long-Running Task indication management
│   │       ├── menu                      # Application menus
│   │       ├── recent-docs               # Recent documents
│   │       ├── search                    # Full-text search
│   │       ├── stats                     # Writing statistics
│   │       ├── tags                      # Tagging management
│   │       ├── targets                   # Writing targets
│   │       ├── tray                      # Tray icon management
│   │       ├── updates                   # Checks for updates
│   │       └── windows                   # Manages all application windows
│   ├── common                            # Shared modules
│   │   ├── modules                       # Various renderer modules
│   │   │   ├── markdown-editor           # The primary Markdown editor
│   │   │   ├── markdown-utils            # Markdown converters and AST
│   │   │   ├── persistent-data-container # Data structure used in the main process
│   │   │   ├── preload                   # Shared renderer process hooks
│   │   │   ├── trusted-types             # Trusted Types
│   │   │   └── window-register           # Shared initialization function for the SPAs
│   │   ├── pandoc-util                   # Various utilities for running Pandoc
│   │   ├── util                          # Utility functions
│   │   └── vue                           # Shared Vue components
│   │       ├── form                      # Form builder
│   │       ├── iris-indicator-utils      # Shader code for the Iris Indicator
│   │       └── window                    # Window Chrome
│   ├── pinia                             # SPA State management
│   ├── types                             # Shared types (deprecated)
│   ├── win-about                         # "About" window
│   ├── win-assets                        # Assets manager
│   ├── win-error                         # Custom error modal
│   ├── win-log-viewer                    # Log viewer
│   ├── win-main                          # Primary application window
│   ├── win-onboarding                    # Onboarding dialog
│   ├── win-insert-images                 # Modal to insert images
│   ├── win-preferences                   # Settings window
│   ├── win-print                         # Print preview
│   ├── win-project-properties            # Project properties dialog
│   ├── win-splash-screen                 # Splash screen
│   ├── win-stats                         # Statistics window with graph view
│   ├── win-tag-manager                   # Tag manager
│   └── win-update                        # Update dialog
├── static                                # Static files that are included in the application during build
│   ├── csl-locales                       # CSL translations
│   ├── csl-styles                        # CSL styles
│   ├── defaults                          # export profiles
│   ├── dict                              # A selection of hunspell dictionaries
│   ├── fonts                             # Fonts
│   ├── lang                              # App translations
│   ├── lua-filter                        # Lua filters for exports
│   └── tutorial                          # Tutorial files, sorted by language
└── test                                  # Unit tests
```

## Command-Line Switches

Both during development and for release builds, the Zettlr binary features a few
command line switches that you can make use of for different purposes.

#### `--launch-minimized`

This CLI flag will instruct Zettlr not to show the main window on start. This is
useful to create autostart entries. In that case, launching Zettlr with this
flag at system boot will make sure that you will only see its icon in the tray.

Since this implies the need to have the app running in the tray bar or
notification area when starting the app like this, it will automatically set the
corresponding setting `system.leaveAppRunning` to true.

> [!NOTE]
> This flag will not have any effect on Linux systems which do not support
> displaying an icon in a tray bar or notification area.

#### `--clear-cache`

This will direct the File System Abstraction Layer to fully clear its cache on
boot. This can be used to mitigate issues regarding changes in the code base. To
ensure compatibility with any changes to the information stored in the cache,
the cache is also automatically cleared when the version field in your
`config.json` does not match the one in the `package.json`, which means that, as
long as you do not explicitly set the `version`-field in your `test-config.yml`,
the cache will always be cleared on each run when you type `yarn start`.

> [!TIP]
> By selecting the appropriate item from the "Help" menu and restarting Zettlr,
> it will automatically start with this flag passed, meaning that it will clean
> the cache for non-technical users.

#### `--data-dir=path`

Use this switch to specify a custom data directory, which holds your
configuration files. Without this switch, the data directory defaults to
`%AppData%/Zettlr` (on Windows 10 and newer), `~/.config/Zettlr` (on Linux), or
`~/Library/Application Support/Zettlr` (on macOS). The path can be absolute or
relative. Basis for the relative path will be either the binary's directory
(when running a packaged app) or the repository root (when running an app that
is not packaged). Remember to escape spaces or quote the path, if necessary. The
`~` character to denote the home directory is not expanded in this case, so make
sure to pass the entire path to your home directory if necessary. Due to a minor
bug in Electron, an empty `Dictionaries` subdirectory is created in the default
data directory, but it does not impact functionality.

#### `--disable-hardware-acceleration`

This switch causes Zettlr to disable hardware acceleration, which could be
necessary in certain setups. For more information on why this flag was added,
see issue [#2127](https://github.com/Zettlr/Zettlr/issues/2127).

## VSCode Extension Recommendations

This repository makes use of Visual Studio Code's
[recommended extensions feature](https://go.microsoft.com/fwlink/?LinkId=827846).
This means: If you use VS Code and open the repository for the first time, VS
Code will tell you that the repository recommends to install a handful of
extensions. These extensions are recommended if you work with Zettlr and will
make contributing much easier. The recommendations are specified in the file
`.vscode/extensions.json`.

Since installing extensions is sometimes a matter of taste, we have added short
descriptions for each recommended extension within that file to explain why we
recommend it. This way you can make your own decision whether or not you want to
install any of these extensions (for example, the SVG extension is not necessary
if you do not work with the SVG files provided in the repository).

If you choose not to install all of the recommended extensions at once (which we
recommend), VS Code will show you the recommendations in the extensions sidebar
so you can first decide which of the ones you'd like to install and then
manually install those you'd like to have.

> [!TIP]
> Using the same extensions as the core developer team will make the code
> generally more consistent since you will have the same visual feedback.

## License

This software is licensed via the
[GNU GPL v3-License](https://www.gnu.org/licenses/gpl-3.0.en.html).

The brand (including name, icons and everything Zettlr can be identified with)
is excluded and all rights reserved. If you want to fork Zettlr to develop
another app, feel free but please change name and icons.
[Read about the logo usage](https://www.zettlr.com/press#usage-rights).
