<div align="center">

![The boot screen](screenshots/boot.png)

# Aperture Education

**It's just [Aperture Tunes](https://github.com/M33RK4/aperture-tunes), but customized to be an education app for math and Programming I (for now).**

[**Download**](#download) &nbsp;•&nbsp; [What's in it](#whats-in-it) &nbsp;•&nbsp; [The manual](MANUAL.md)

</div>

> [!CAUTION]
> ## NEVER download this app from anywhere else but here
>
> **The only official place is this repo: [github.com/M33RK4/aperture-education](https://github.com/M33RK4/aperture-education).** Not another website, not somebody's copy of this repo, not a file someone sent you. The app isn't signed, so your PC can't warn you if somebody put a virus in it.
>
> Got it from anywhere else? **Don't open it. Delete it.**

## What's in it

| | |
|:---:|:---:|
| ![The course](screenshots/course.png) | ![The compiler](screenshots/compiler.png) |
| **Programming 1**<br>30 small levels up to the exam, in Bosnian or English | **Compiler**<br>Write and run C++. It explains your mistakes while you type |
| ![The test simulator](screenshots/test.png) | ![Starting a study session](screenshots/study.png) |
| **Test simulator**<br>4 tasks, 2 hours, no help, and a grade at the end | **Study mode**<br>Full screen until you're done, with breaks if you need them |
| ![The calculator](screenshots/calculator.png) | ![The graph](screenshots/graph.png) |
| **Calculator**<br>Looks like math on paper, and solves equations too | **Graph**<br>Type anything, it draws it |
| ![The workspace](screenshots/workspace.png) | ![Now Playing with the record slid out](screenshots/now-playing.png) |
| **Workspace**<br>An endless board for notes, math and pictures | **Music**<br>The whole player from Aperture Tunes |

**And also:** timers and alarms • Claude, ChatGPT or Gemini in a tab • Spotify in a tab (optional) • study statistics • lyrics, equalizer and playlists • a tagger that fixes your songs' names and covers • amber, blue, pink, purple or cherry blossom • lighter screen effects for slower PCs

## Download

Get it from the [**Releases**](https://github.com/M33RK4/aperture-education/releases) page:

| You have | Get this |
|---|---|
| **Windows** | `Setup.exe` (or `Portable.exe`, that one doesn't install anything) |
| **Ubuntu, Mint, Debian** | `Setup.deb` |
| **Any other Linux** | `Portable.tar.gz` |
| **Mac with an M1 or newer** | `Mac (Apple Silicon).zip` |
| **Older Mac** | `Mac (Intel).zip` |

Windows and Macs complain the first time, because signing an app costs money. Click yours to see what to do:

<details>
<summary><b>Windows</b></summary>

<br>

When **"Windows protected your PC"** shows up, click **More info** → **Run anyway**.

For the compiler you need **Visual Studio** with **Desktop development with C++** (the free Community edition is fine).

</details>

<details>
<summary><b>Linux</b></summary>

<br>

Double-click the `.deb`, or run this in the folder it's in:

```
sudo apt install ./Aperture*Setup.deb
```

With the `.tar.gz`, unpack it and start `aperture-education`. For the compiler you need `g++`.

</details>

<details>
<summary><b>Mac</b></summary>

<br>

Drag the app into **Applications**. macOS will say it's damaged. If you got it from this repo, it isn't. Paste this into **Terminal** and press Enter:

```
xattr -cr "/Applications/Aperture Education.app"
```

You need macOS 13 or newer, and for the compiler `xcode-select --install`.

</details>

<details>
<summary><b>I already have an older version</b></summary>

<br>

Quit it first (right-click its icon by the clock, then Quit), then run the new one. Your settings, notes, code and history stay. The app tells you when there's a newer version.

</details>

## Good to know

- **Stuck in a locked study session?** Ctrl+Alt+Del always works on Windows. Sign out or restart from there.
- **Your stuff stays on your PC.** You don't need an account, and the app doesn't track you. The [manual](MANUAL.md#security-concerns) says exactly what goes online.
- **The Linux and Mac versions** are the least tested. If something's off, tell me.
- It's a personal project, so it isn't bug free and I'm still working on it.

**Want to know how everything works?** It's all in the [manual](MANUAL.md).

## Credits

I made it with the assistance of Opus 5.5

This is a personal fan project, not a real product. It isn't for sale and isn't affiliated with Valve in any way. **Portal, Aperture Science and the Aperture logo** belong to **Valve Corporation**. Song info comes from iTunes, MusicBrainz and the Cover Art Archive, and lyrics from [LRCLIB](https://lrclib.net).

The cake is a lie, but the tags are accurate. :D
