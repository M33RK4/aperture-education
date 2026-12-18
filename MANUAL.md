# The Aperture Education manual

Everything the app can do, in detail. Just looking around? The [README](README.md) is the short version.

- **[Installing](#installing)**: [On Windows](#on-windows), [On Linux](#on-linux), [On a Mac](#on-a-mac), [What's different on Linux and Mac](#whats-different-on-linux-and-mac)
- **[Studying](#studying)**: [The locked study mode](#the-locked-study-mode), [Calculator](#calculator), [Graph](#graph), [Workspace](#workspace), [Timers](#timers), [AI](#ai)
- **[Programming 1](#programming-1)**: [The course](#the-course), [The test simulator](#the-test-simulator), [The compiler](#the-compiler)
- **[Options](#options)**: [Optimization](#optimization)
- **[The music player](#the-music-player)**: [Finding and picking songs](#finding-and-picking-songs), [Looking at tags](#looking-at-tags), [Editing tags yourself](#editing-tags-yourself), [Queue and playlists](#queue-and-playlists), [Now playing](#now-playing), [Controls](#controls), [Equalizer](#equalizer), [Statistics](#statistics)
- **[The tagger](#the-tagger)**
- **[Good to know](#good-to-know)**
- **[Security concerns](#security-concerns)**
- **[Credits](#credits)**

---

## Installing

Grab the newest version from the [Releases](https://github.com/M33RK4/aperture-education/releases) page of this repo, **and never from anywhere else**. Before you download, check that the address in your browser starts with `github.com/M33RK4/aperture-education`.

You need a 64-bit PC with Windows or Linux, or a Mac with macOS 13 (Ventura) or newer.

| You have | Get this |
|---|---|
| Windows | **`Aperture Education Setup.exe`** |
| Windows, without installing | **`Aperture Education Portable.exe`** |
| Ubuntu, Linux Mint, Debian | **`Aperture Education Setup.deb`** |
| Any other Linux | **`Aperture Education Portable.tar.gz`** |
| A Mac with an M1 or newer | **`Aperture Education Mac (Apple Silicon).zip`** |
| An older Mac | **`Aperture Education Mac (Intel).zip`** |

(GitHub puts dots where the spaces are in those names, that's fine.)

The first time you open it, it asks for a username. That's only for the screen and it stays on your PC.

Every time it starts there's a short boot screen: the old terminal powers up, the logo rolls in across the name like in the Portal intro and it runs through your music before saying welcome back. Press any key or click to skip it, or turn it off in the options under **LOOK**.

**When there's a newer version,** a little note shows up in the side menu above **TOOLS**. Click it and the download page opens in your browser. The app never downloads anything by itself, and you can turn the check off in the options under **WINDOW**. Your settings, playlists, notes, code and history are kept in their own folder, so installing over an older version doesn't touch them.

**Coming from "Aperture Tunes & Education"?** That's what this app used to be called. Quit the old one first (right-click its icon by the clock, then Quit) and run the new Setup. Everything you had in there moves over by itself the first time the new one opens.

### On Windows

Run the Setup. It asks where you want it and whether you'd like a desktop shortcut, and that's it. The portable one doesn't install anything: just double-click it, it only takes a little longer to start each time.

Windows will probably show a **"Windows protected your PC"** screen the first time. That's because the app isn't "signed", and signing costs money that doesn't make sense for a hobby project. To open it anyway:

> Click **More info** → **Run anyway**

Some antivirus programs might be suspicious of it for the same reason. **Only do this if you got the file from [this repo](https://github.com/M33RK4/aperture-education).** If it came from anywhere else, delete it.

For the compiler you need **Visual Studio** with the **Desktop development with C++** workload (the free Community edition is fine). If it's missing, the console in the app tells you how to get it.

### On Linux

**Ubuntu, Linux Mint, Debian and their relatives:** double-click the `.deb`, or install it in a terminal from the folder it's in:

```
sudo apt install ./Aperture*Setup.deb
```

It shows up in your app menu, and `apt` normally installs `g++` along with it, which is what the compiler uses. To remove it again: `sudo apt remove aperture-education`.

**Anything else (Fedora, Arch...):** unpack the `.tar.gz` wherever you like and start `aperture-education` in there. `./add-to-menu.sh` puts it in your app menu. For the compiler you need `g++`: `sudo dnf install gcc-c++` on Fedora, `sudo pacman -S gcc` on Arch.

**Hiding to the tray** needs a desktop that has one. If the icon doesn't show up, just start the app again and the window comes back.

### On a Mac

The Mac version is put together without a Mac, so it's the least tested of the three. If something's off, tell me.

1. Double-click the zip and drag **Aperture Education** into your **Applications** folder.
2. The app isn't signed by Apple (that costs money every year), so macOS will say it's damaged or can't be checked. If you got it from this repo, it isn't damaged (if you didn't, delete it). Open **Terminal**, paste this and press Enter:

   ```
   xattr -cr "/Applications/Aperture Education.app"
   ```

3. Open it like any other app. You only have to do this once (and again after an update).

If it still doesn't open, run this too:

```
codesign --force --deep --sign - "/Applications/Aperture Education.app"
```

For the compiler you need Apple's free command line tools: `xcode-select --install` in Terminal.

### What's different on Linux and Mac

- **The compiler is `g++` or `clang++`,** because the Visual Studio from the exam only exists for Windows. It's set up to be as close as it gets: the same C++ version, the same `rand()` numbers, `strcpy_s` works, and an uninitialised variable is an error. The messages are worded differently than in the exam, but the explanations next to them are the same. One thing to watch for: they accept plain `strcpy`, while Visual Studio refuses it (error C4996), so use `strcpy_s` if you're practising for the exam.
- **The study lock is a bit weaker.** The app still goes full screen, can't be closed and keeps coming back to the front. But Linux doesn't let an app switch off Alt+Tab or the Super key, and on both of them a killed app can't open itself again in strict mode (the session carries on when you open it).

---

## Studying

The study tools are at the top of the side menu and they're always there. **BEGIN STUDYING** above them is the serious part.

### The locked study mode

Click **BEGIN STUDYING** and pick until when. The app goes full screen and stays there until that time: Alt+Tab, Alt+F4 and the Windows key stop working, the window can't be closed or minimised, and your other screens get covered. The music keeps playing and all the study tools are still there.

- **Breaks:** **TAKE A BREAK** lifts the lock for as long as you pick, two hours altogether per session. You get a warning before it's over, and then it locks again by itself. Come back early and the rest stays for later.
- **Longer:** you can extend a session, but never make it shorter.
- **Giving up:** there is a way to end it early, but you have to type out a long sentence about abandoning the test. Exactly.
- **STRICT MODE** takes that away too: no ending it early and no breaks, and if the app gets closed anyway it opens straight back up. It can also switch off Task Manager for as long as the session runs, if you allow it once. It's in the options under **STUDYING**, or right there when you start a session.

**In an emergency,** Ctrl+Alt+Del always works on Windows. Sign out or restart from there. The session picks up where it left off the next time you open the app.

**STATISTICS → STUDY TIME** keeps track of it: how long you studied today, this week and this month, how many days in a row, your sessions, and when in the day you usually study.

![The study time statistics](screenshots/study-time.png)

### Calculator

Type math the normal way and it builds the real thing as you go: `/` makes a fraction, `^` a power, `sqrt` a root, and you can put anything inside anything. Space or → steps back out.

Everything you work out stays on the tape. Click a line to write it again, click an answer to use it, and ↑ / ↓ go through what you wrote before. Besides normal sums:

- `a = 5` keeps a number in a letter, and `f(x) = x² + 1` makes your own function.
- `2x + 3 = 11` solves for the letter that has no value.
- `3 > 2` tells you TRUE or FALSE.

It knows sin, cos, tan and their relatives, logarithms, gcd, lcm, combinations and more, in radians or degrees.

### Graph

Every line on the left is one thing to draw, written with the same editor as the calculator:

- `y = x^2` (or just `x^2`), `x = y^2`, or a whole equation like `x^2 + y^2 = 25`
- `y > x` or `x^2 + y^2 < 9` for a shaded area
- `(2, 3)` for a point
- `a = 2` for a number with a slider, which you can use in any other line
- `f(x) = sin x` for your own function

Drag to move around, scroll to zoom, and hover over a curve to read it. Click a curve and its roots, highest and lowest points and where it crosses the others show up as little circles.

### Workspace

A board that goes on forever, for notes, pictures and the strings between them, like a detective's wall. Double-click an empty spot for a note. Notes can have bold, italic and crossed out text in different sizes, and real math (**Ctrl+M**). **[ + PICTURE ]** puts pictures from your Pictures folder on the board. Point at the side of a note and drag its pin onto another one to tie them together with a string. Everything stays where you leave it.

### Timers

A **timer**, a **stopwatch** with laps (and you can save a time under a name, like how long a task took you), and **alarms** that ring once or every day, with a snooze. They keep going whatever screen you're on, but the app has to be open, even if it's only in the tray.

### AI

**CLAUDE**, **CHATGPT** and **GEMINI**: pick your favourite at the top. Each one is the real website inside the app, with its own sign-in that stays, so switching between them doesn't sign you out of any.

The one you pick is also the one the course's **ASK** button uses. ASK pastes the question into the chat box for you, and nothing gets sent until you press send yourself, so you can read it or add to it first.

---

## Programming 1

Two tabs in the side menu work together for this one: **PROGRAMMING 1** is the course and the test, and **COMPILER** is where you write and run the code.

### The course

It takes you up to the four tasks of the Programming 1 exam one idea at a time. There's a part for each exam task:

1. **Random numbers and digits:** printing, variables, if, loops, taking a number apart into its digits, and rand().
2. **Rock, paper, scissors:** characters, switch, && and ||, a random pick and a game loop with points.
3. **Functions and recursion:** functions, prototypes, recursion, and turning a number into binary.
4. **Pointers, structs and dynamic memory:** pointers instead of [], new and delete, C strings, structs with their own functions, and a dynamic matrix.

That's 30 levels on one long winding path. Finished ones light up with a ✓, the next one has a **CONTINUE** bubble over it, and at the end of each part there's a cake: that's the exam task itself. The card at the top says which part you're in, and the numbers **1 2 3 4** next to it jump straight to one. Nothing is locked, so if you're taking the partial exam you can go right to parts 3 and 4.

**Already know something?** Check it off with the little box next to the level (**I KNOW THIS**), or on the level's own page. It counts as finished, **CONTINUE** skips over it, and clicking the box again takes it back. **[ ✓ I KNOW THIS WHOLE TASK ]** at the top of a part checks off everything in it at once. Levels you checked off yourself look a bit darker than the ones you solved, and if you solve one later it turns into a normal ✓.

The lessons are in Bosnian or English: switch with **BOSANSKI / ENGLISH** at the top. Either way the programs print in Bosnian, like in the exam.

The guide and the compiler are two separate tabs, so neither has to share the screen:

- **1 // GUIDE** is for reading. Click a level to open its page: the explanation, examples and the task at the end. **[ ◂ LEVELS ]** (or Esc) goes back to the path.
- **2 // COMPILER** is for writing. **WRITE THE CODE ▸** on a level's page opens it there with that level's own file. It fills the whole window, and the task sits in the **TASK** panel under your code.

In both you'll find:

- **✓ CHECK** (in the compiler) builds your program and runs it a few times with set input. rand() gives set numbers during a check, so it knows exactly what should come out. It tells you in plain words what's right and what isn't (like "in C++, -3 % 2 is -1, not 1"). It also catches what the exam forbids: square brackets in task 4, a loop where recursion is required, and memory made with new that never gets deleted. When everything passes, the level gets its ✓ on the path and a button takes you to the next one.
- **HINT** shows one hint at a time.
- **ASK** takes the task, your code and what went wrong to the AI you picked in the AI tab, and asks it for advice instead of the finished answer. On a level's page it asks for a simpler explanation instead.
- **SOLUTION** shows a model answer (after asking if you're sure), and **START OVER** (in the compiler) puts the level's code back to how it started.

Your code in each level saves as you type, and the app remembers which levels you've finished and which one you were on.

### The test simulator

**[ START TESTING ]** at the top of the course (or the platform at the end of the path) opens the **test chambers**: six tests from real exams, open from the start, so you don't have to finish the guide first. Each chamber has a sign like the ones in Portal: its number, how many chambers you've passed, icons for what its four tasks are about and which rules it uses (hover one to see what it means), and a box in the corner that gets a check mark once you've passed it. **← →** go to the chamber before or after, in any order. Each test is as close to the real thing as I could get it:

- **4 tasks** from a real exam, worth 100 points together.
- **2 hours** on the clock. It can't be paused, and it keeps going even if the app gets closed. When the time runs out, the test finishes and gets graded by itself.
- **The app locks**, like a study session: full screen, no Alt+Tab, no Alt+F4, no Windows key, no closing it, and no breaks. **[ FINISH TEST ]** (or the time running out) is the way out. With **STRICT MODE** on, its rules apply as well: no Task Manager, and if the app gets closed anyway it opens straight back up. The window before the test begins says all of this, and strict mode can be switched on or off right there. A study session that was already on carries on after the test.
- **You start from an empty file.** Every `#include` is yours to write.
- **No help:** no hints, no solutions, no suggestions while you type. The guide, your own files and the AI tab are closed until you finish. Mistakes still get marked, like they do in Visual Studio.
- **[ SUBMIT TASK ]** hands a task in, but you can go back and change it as often as you like until you press **[ FINISH TEST ]**. That's when it gets graded.

You earn points for each part of a task that works, so a task that's half right gets you something. One that doesn't build gets 0. Then it's:

| Score | Grade |
|---|---|
| below 55% | not passed |
| 55 – 64% | 6 |
| 65 – 74% | 7 |
| 75 – 84% | 8 |
| 85 – 94% | 9 |
| 95 – 100% | 10 |

The results show what worked and what didn't in every task, with your code and a model solution next to it. You can take each one as often as you want, and all your tries stay on the list.

### The compiler

**COMPILER** is a code editor that builds with the real Visual Studio on your PC, set up like a new Visual Studio console project (Debug, x64). So you get the same errors and warnings as in the exam, like C4996 when you use strcpy. (On Linux and Mac it's `g++` or `clang++`, see above.)

It takes up the whole window: the side menu, the logo and the dials make room for your code. **[ ☰ MENU ]** brings the side menu back whenever you want to go somewhere else, and the music controls stay at the bottom (**▼ HIDE** puts those away too).

- **It marks mistakes while you type.** Stop for a moment and whatever's wrong gets a red line under it, without building anything. The first one is spelled out under the code, and the **ERROR LIST** has all of them, each with an explanation of what it usually means. Click one to jump to its line.
- **[ ▶ RUN ]** (F5 or Ctrl+F5) builds and runs your program. Its output shows up in the console under the code, and when it asks for input you type straight into the console and press Enter. If the program crashed, it says why in plain words (a null pointer, endless recursion, writing past the end of an array, and so on). Memory that never got deleted gets reported too.
- **[ ■ STOP ]** (Shift+F5) stops a program that's still running, and **[ BUILD ]** (Ctrl+Shift+B) builds it without running.
- **[ MY FILES ]** shows or hides your own Solution Explorer. Make, rename and delete `.cpp` files, or click **[ OPEN FOLDER ]**. Deleted files aren't really gone: they move into a `deleted` folder next to the others.
- **It finishes what you type.** Start a word and a list comes up, **Tab** takes the marked one: `#inc` becomes `#include <iostream>`, `us` becomes `using namespace std;`, `fo` becomes a whole `for` loop. It knows the headers, C++'s own words, the usual functions (and which header they come from), the names in your own code, and what's inside a struct after `.` or `->`. ↑ and ↓ pick another one, a click works too, Esc closes the list, and Ctrl+Space opens it (Option+Space on a Mac).
- **Tab gets you out of brackets.** Right in front of a `)`, `]`, `}`, `;` or a closing quote it steps over it. In a `for`, `if` or `switch` it put in for you, Tab goes on to the next part to fill in. Anywhere else it indents like always.
- The rest works like you'd expect: colours, auto-indent, closing brackets, Shift+Tab to move lines back, Ctrl+/ (or Ctrl+K Ctrl+C / Ctrl+K Ctrl+U) to comment lines out, Ctrl+D to duplicate a line, Alt+↑ / ↓ to move lines, and Ctrl+S to save (it saves by itself anyway).
- Drag the edge of the file list or of the panel under the code to make them bigger or smaller.

The very first build takes a few seconds longer while it gets set up.

---

## Options

Everything's under **⚙ OPTIONS** at the bottom of the side menu, sorted into seven sections. If you can't find something, type it into the search box at the top ("clock", "tray", "colour"...).

- **MUSIC:** your music folders, lyrics, the automatic playlists, and the **Spotify tab**: switch it on and **SPOTIFY** shows up in the side menu in place of the music player here: Now Playing, Library, Queue, Equalizer, Statistics, Playlists and the play bar are put away (and your own music stops) until you hide Spotify again. Log in with your Spotify account once and listen right inside the app. Its page takes on the screen colour, the typewriter font and square corners, so it looks like part of the app. It gets the whole window (Spotify has its own player bar), and **[ ☰ MENU ]** at the top brings the side menu back. The first time, the app fetches Widevine (the copy protection Spotify's music uses) from Google, which takes a few seconds. It keeps working in a study session and during a test. **[ LOG OUT OF SPOTIFY ]** removes everything Spotify saved on your PC.
- **SOUND:**
  - **Crossfade** fades one song into the next, anywhere from 0 to 12 seconds. Some songs are made to run straight into each other though, so you can tick **NO FADE BETWEEN SONGS OF AN ALBUM THAT PLAY IN ORDER**, or use **[ + ADD EXCEPTION ]** for any two songs that should always go straight from one to the other (like Parabol → Parabola). With crossfade off, every song goes straight into the next one with no gap at all.
  - **Same loudness** plays quiet and loud songs at about the same volume. Every song gets measured the first time it plays, and a song is never turned up so far that it would crackle.
  - **Sleep timer:** show or hide its button.
- **LOOK:** five screen colours (amber like the old lab terminals, blue like the other portal, hot pink, purple, or cherry blossom with a cherry tree in bloom behind everything and petals falling), the logo at the top glowing white like neon (or in the screen colour like before), covers in their real colours or tinted to match the screen, the Now Playing layout, and the boot screen.
- **OPTIMIZATION:** explained below.
- **WINDOW:** what happens when you close it (quit, keep playing in the tray, or switch to a **mini player** you can drag anywhere), the window buttons on the left or right, when the mouse pointer hides, whether the app checks for new versions, and **WHAT'S NEW**: after every update a window shows what changed, once, and this brings it back.
- **ACCESSIBILITY:** **24-hour or 12-hour time** (14:05 or 2:05 PM) everywhere in the app.
- **STUDYING:** strict study mode.

### Optimization

![What stays on](screenshots/light.png)

Anything that moves makes your PC draw the whole screen again, and that's nearly all the work this app does. Cut the movement and the app looks the same, but the processor and the graphics card have far less to do.

You choose what gets cut. Under **WHAT STAYS ON** there's a list of everything that moves (the rolling glow, the display of dots, the turning logo, the record and the cassette, the oscilloscope, blinking, sliding, typed titles, the start-up animation, Wrapped and the cherry blossoms). Tick what you want to keep, everything without a tick stands still. The small bar next to each one shows how much work it is for your PC (up to three blocks), and the big bar above the list, **STRESS TAKEN OFF YOUR PC**, adds up the blocks of everything you've cut. **[ CUT EVERYTHING ]** and **[ KEEP EVERYTHING ]** do it in one go.

While the app is in the tray or minimised it doesn't draw anything, whatever is ticked.

---

## The music player

Your **library** is everything in your Music folder. If your music lives somewhere else, go to **⚙ OPTIONS** at the bottom of the side menu and hit **[ ADD FOLDER ]**. You can add as many folders as you like, and it checks them for new songs every time you open the app.

![The library](screenshots/library.png)

### Finding and picking songs

Sort by **ALBUMS**, **ARTISTS**, **GENRES** or **ALL SONGS** at the top, and show albums as a **[ LIST ]** or a **[ GRID ]** of covers. **SEARCH** finds songs, artists and albums as you type, and **Ctrl+F** jumps straight to it from anywhere.

Clicking a song selects just that one (click it again to let go of it). Ctrl-click or the tick box adds songs without losing the ones you already picked, and shift-click grabs a whole range. Double-click a song to play it. If something's already playing, it goes to the end of the queue instead of cutting in.

**[ ADD TO QUEUE ]** and **[ PLAY NOW ]** work on whatever you've ticked, or on the whole list if you haven't ticked anything. With one song selected, the bar at the bottom tells you how many times you've played it, when you last did, and how long you've listened to it in total.

In the **[ GRID ]** of albums you can pick several at once: shift-click or ctrl-click albums (again to let one go), or drag a box around them (hold shift or ctrl to add to the ones you have). A bar at the bottom shows how many songs that is and how long they last, with **[ PLAY ]**, **[ SHUFFLE ]**, **[ PLAY NEXT ]** and **[ ADD TO QUEUE ]**, and right-clicking one of them gives you the menu for all of them. **Ctrl+A** picks every album on the screen, and **Esc** or a click on an empty spot lets go of them. A plain click still opens an album.

Right-click a song or an album cover for everything else: play now, play next, add to the queue or a playlist, go to the album, statistics, and viewing or editing its tags.

### Looking at tags

Tick **SHOW TAGS** next to the search and a **TAGS** panel shows up on the side. Select a song and you'll see its cover, title, artist, album artist, album, track and disc number, year, genre, length and file name. Anything that should be there but isn't shows up as **MISSING** in red, so the songs that need fixing are easy to spot.

**VIEW TAGS** (in the right-click menu, or **[ ALL TAGS ]** in the panel) shows everything that's actually written in the file right now, plus how big the cover is and the file's format, quality and folder. Nothing gets looked up online for this.

### Editing tags yourself

**EDIT TAGS** puts the song's title, artist, album artist, album, track and disc numbers, year and genre into boxes you can change. It's in the tags panel, in VIEW TAGS, in a song's statistics and in the right-click menu. Change what you want and press **[ SAVE ]** (or Enter).

It writes straight into the song's file and only touches the boxes you changed. The cover, lyrics, comments and the file name all stay as they were, and your library updates right away. Clear a box to take that tag out. Boxes you've changed light up and say **EDITED**, and **Esc** or **[ CANCEL ]** gets you out without saving.

You can edit a whole album or a bunch of ticked songs in one go. Boxes that are the same in every song show that value. Boxes that differ say **KEEP**: leave them empty and each song keeps its own, or type something to give it to all of them. Titles and track numbers aren't there, since every song has its own.

If you'd rather have it done for you, **[ AUTO-TAG ]** under the cover sends the songs to the tagger. Editing works on `.mp3`, `.flac` and `.m4a` files, same as the tagger.

### Queue and playlists

**QUEUE** shows what's coming up. Drag a song (or its **≡**) up or down to move it: the songs around it slide out of the way to make room, and the list scrolls by itself near the top or bottom. **✕** takes a song out, and double-click jumps to it. **[ SAVE AS PLAYLIST ]** turns the queue into a playlist, and your playlists show up in the side menu. Playing a playlist replaces the queue and starts straight away. You can rename, delete and reorder them.

If you turn on **AUTO PLAYLISTS** in the options, three more show up that sort themselves out: **MOST PLAYED** (your top 50), **RECENTLY ADDED** (new songs from the last 30 days) and **NOT PLAYED LATELY** (songs you used to play but haven't in 6 weeks). They update on their own, and **[ SAVE AS PLAYLIST ]** keeps a copy of one as a normal playlist.

### Now playing

Now Playing is made of panels you arrange yourself: **ALBUM ART**, **OSCILLOSCOPE**, **APERTURE**, **CASSETTE**, **SONG INFO**, **LYRICS** and **UP NEXT**. Put them next to each other or on top of each other, as many as you like (each one once) and at any size, like the cover, the oscilloscope and the lyrics side by side. Everything grows with its panel, so a big screen gets a big cover.

Drag the line between two panels to give one more room and the other less, any time (double-click a line to share the room evenly). Click **[ LAYOUT ]** in the title bar to move them around: pick a panel up and drop it on any side of another one, or along an edge of the whole screen, and a box shows where it will go before you let go. Dropping it in the middle of another panel swaps the two. The panels that aren't on the screen wait in the title bar to be dragged in (or clicked: they go along the right edge), each panel's name is a menu for showing something else there, and **✕** takes one away. **[ READY-MADE ]** has the four classic displays (album art, oscilloscope, aperture and cassette, laid out like they always were: click one for UP NEXT under the song, or pick the lyrics from its little menu) and a couple of mixed layouts (**✕** throws one away, **BRING BACK THE READY-MADE ONES** puts them back). **SAVE THIS LAYOUT...** keeps the one on the screen under a name of your own, in the same menu, and **✕** deletes it again. Right-clicking a panel does all of that too, without going into LAYOUT.

- **ALBUM ART:** the cover. Click it and a record slides out and spins while the song plays. Grab the record and turn it to wind through the song. Click the cover again to put the record away.
- **OSCILLOSCOPE:** the sound wave, like an old lab monitor.
- **APERTURE:** the logo's 8 blades push out with the music like a speaker: all of them together on the kick, and each one with its own part of the sound, while the whole aperture slowly turns. It moves just as much on loud songs as on quiet ones.
- **CASSETTE:** a tape deck. The song's cover and name go on the cassette's label, and the reels turn and the tape winds across as the song plays. Skip a song, jump somewhere in it or click **REW** / **F.FWD**, and the reels spin and the tape winds over there with the **REW** or **F.FWD** lamp lit. Grab a reel and turn it to wind the tape yourself. On the sides there's a VU meter for each channel (with a red **PEAK** light for the loudest hits), a tape counter, and the transport lamps, which are buttons too: **PLAY**, **PAUSE**, and **REW** / **F.FWD** for 10 seconds back or forward. In a narrow panel only the cassette itself shows.

![The tape deck in blue](screenshots/cassette.png)

Pausing freezes the record, the reels and everything else right where they are. When the song changes, the old title backspaces away and the new one types itself in, like on a terminal.

In the **LYRICS** panel, if the lyrics have timings, the line being sung lights up and they scroll along with the song, and you can click a line to jump there. Lyrics saved in the song's file always come first. If there aren't any, they get downloaded from LRCLIB and kept, so they still show up next time you're offline. If you'd rather it never went online for lyrics, set **LYRICS** to **[ ONLY FROM THE FILE ]**. Downloaded lyrics have a **[ SAVE TO FILE ]** button too, which writes them into the song itself so your phone's music app shows them as well.

### Controls

The player bar at the bottom has shuffle, previous, play/pause, next and repeat (click repeat again for **repeat one**, it shows a little 1), plus the seek bar and volume. **Space** plays and pauses, **Ctrl + ← / →** skips, and your keyboard's media keys work too.

**Just here to study?** **▼ HIDE** at the right end of the player bar puts it away, and everything else grows into the space. It stays away the next time you open the app too. **▲ PLAYER** in the bottom right corner brings it back. Hiding it doesn't stop the music, and Space and the media keys keep working.

If you turn on the **SLEEP TIMER** in the options, a little moon shows up next to EQ. Pick 15 minutes up to 2 hours, or the end of the song that's playing, and the music fades out and stops on its own.

**Esc** closes whatever popup or menu is open. If nothing is, it takes you back to the screen you were on before (or to Now Playing if there's nowhere to go back to).

### Equalizer

On page **1 // BANDS**, turn it **[ ON ]** and pick 3, 5, 10, 15 or 31 bands. Drag a slider up or down, and double-click it to reset it. Switching the number of bands keeps the shape of your curve.

Page **2 // EFFECTS** has dials for **bass boost**, **surround** (makes the stereo wider) and **channel balance**, plus **stereo / mono**, volume, and a **preamp** (off, headroom to make room for EQ boosts, or a boost). Grab a dial and turn it like a real knob, and double-click to reset it.

### Statistics

**STATISTICS** in the side menu shows how long you've listened in total, how many songs you've played, today, your longest listening session, a chart of minutes per day, and your top artists, albums and genres. Switch between **7 DAYS**, **30 DAYS** and **ALL TIME** at the top.

Right-click a song or album and pick **VIEW STATISTICS** for its own numbers: plays, time listened, first and last played, where it ranks, how often you skipped it, and plays per week.

**MONTHLY REPORTS** writes up a month of your listening like an Aperture test review: your hours (and how that compares to the month before), songs played, songs you played for the first time, your biggest day, your top songs and favourites, when in the day you listen, and a few dry remarks about all of it. When a new month starts, the app tells you last month's report is ready.

**WRAPPED** plays a month or a year of your listening back to you as a short animated show: how many minutes you listened, your number one song and your top five, the artist you couldn't leave alone, your top album and genre, when in the day you listen, your longest streak and biggest day, and what kind of test subject all that makes you. The slides move on by themselves. Click (or **→**) for the next one, click the left side (or **←**) to go back, hold the mouse down to pause, and **Esc** closes it. The last slide sums it all up and can play your top songs. Every month and year you've listened in gets its own card, and the app tells you when last month's Wrapped is ready (and in December, this year's).

**The statistics are shared with the normal Aperture Tunes.** If you have both apps, they show the same listening history: what you play in one counts in the other too, and both can be open at the same time without losing anything.

---

## The tagger

You'll find it in the side menu under **TOOLS**. If some songs in your library are missing their tags, **NEEDS TAGGING** shows up in red above it, and **[ SEND TO TAGGER ]** loads them straight in.

Here's what it fixes:

- **Tags:** the right title, artist, album, track number, year and genre.
- **Album cover:** adds the proper cover art.
- **File name:** renames the file to just the song title, so `01. Artist - Song (Official Video) [320kbps].mp3` becomes `Song.mp3`.
- **Artist:** only tags the **main artist**, so songs with features don't end up scattered all over your music app. "Calvin Harris, Dua Lipa" gets tagged as just Calvin Harris.

And what it leaves alone: lyrics, composer and anything else it doesn't fix stay in the file (old comments and website links that download sites stamp in do get removed). If a match has no year or genre (MusicBrainz has no genres), the song keeps the one it already had, and if a cover fails to download, the old cover stays.

How to use it:

1. **Add some songs.** Drop `.mp3`, `.flac` or `.m4a` files anywhere on the window, or click **CLICK TO BROWSE** to open the built-in **File Access Terminal**:
   - Click folders to open them. **[ UP ]** goes back a level, and you can type a path into the bar too.
   - Tick the songs you want. Shift-click selects a range, and **[ SELECT ALL ]** grabs the whole folder.
   - **[ ADD WHOLE FOLDER ]** loads every song in the folder. Tick **INCLUDE SUBFOLDERS** to dig into the folders inside it as well.
   - Drag the line between the side list and the files to make the side list wider or narrower.
   - Then hit **[ LOAD ]**. It remembers the last folder you were in.
2. **Click [ SCAN ].** It looks up each song at about 20 songs a minute (the music databases limit how fast it can ask). The album already in a song's tags, and a track number at the start of its file name, help it pick the right version of an album.
3. **Check the results.** Every song shows what it matched and how sure it is (`|||||||||. 94%`).
   - **[ EDIT ]** on a song lets you pick a different match, change any field, or search again with your own text, like `Artist - Song`.
   - Untick a song to leave it out.
   - **VERIFY** means it wasn't completely sure, so give that one a look.
4. **Click [ APPLY ], then [ SAVE ]** and pick one:
   - **Overwrite originals** puts the tagged songs back where they came from, renamed to the clean title. A copy of every original is kept first, so **[ UNDO LAST SAVE ]** can put them all back. It only keeps the last overwrite: the next one replaces it. Only songs you picked in the file browser can be overwritten, not ones you dragged in. Your playlists and queue follow the renamed files (and follow them back on undo).
   - **New folder:** pick a spot in the same file browser and click **[ SAVE HERE ]**. It makes a folder for each album right there, named after the album. If that album already has a folder, the songs go into it and nothing gets replaced. Your originals stay untouched.

Two options at the bottom of the song list:

- **FEAT. IN TITLE** keeps "(feat. Someone)" in the song title.
- **TRACK # IN FILENAME** names files `05 - Song.mp3` instead of `Song.mp3`.

---

## Good to know

- **Formats:** the player plays `.mp3`, `.flac`, `.m4a`/`.aac`, `.ogg`, `.opus` and `.wav`. The tagger fixes `.mp3`, `.flac` and `.m4a`, and anything else shows up as UNSUPPORTED there. `.wma` and Apple Lossless `.m4a` files can't be played (their tags can still be fixed).
- **Singles:** if a song only came out as a single, the tagger sets its album to the single (like _One Kiss - Single_), so it never ends up under "Unknown Album". If a song is on both an album and a single, it goes with the album.
- **No match:** if the tagger can't find a song, it leaves it alone when saving instead of saving it half-tagged (and won't overwrite it either). Try **[ EDIT ]** and search with the artist and title.
- **The numbers in the small box next to the logo** are your average match confidence in the tagger, songs tagged all-time, and minutes in this session.
- **Change your username** by clicking `User:` at the bottom of the side menu.

---

## Security concerns

Short version: nobody on the internet can get into your PC through Aperture Education, and nothing it reads from your songs or downloads can run on your PC. Here's what keeps it that way, and what's good to know.

**What it does to keep you safe**

- **The built-in server only answers the app.** The screens talk to a small server inside the app that only listens on your own PC. Every time the app starts it makes up a new secret key, and the server ignores anything that doesn't have it. So other programs, other accounts on the same PC and websites can't use it to look through your folders or touch your files.
- **Song tags, file names and lyrics only ever show up as text.** A song with weird stuff hidden in its tags can't run anything. The worst a broken file can do is not load.
- **[ OPEN FOLDER ] only opens folders**, so it can never be used to start a program. Links only open web pages, in your normal browser.
- **The app can't be used as a disguise.** It won't start as a plain Node.js program or with debugging switches, which is a trick some malware uses to hide inside apps you already trust. (The Mac version doesn't have this one, switching it on takes a Mac.)
- **Spotify is kept apart the same way.** Its page gets its own storage and can't see your files, your library or the app itself. The app gives it the screen colour by recolouring Spotify's own style files, and reads nothing else on the page. Only Spotify and its login pages open inside it, every other link opens in your normal browser, and it can't use your microphone or camera.
- **Every AI in the AI tab is kept apart**, from the rest of the app and from the other two. Each one runs in its own sandbox with its own storage and can't reach the app or your files. Only claude.ai, chatgpt.com and gemini.google.com themselves get to use the microphone, the camera and what's on your clipboard, never a sign-in page or a site they link to.
- **Your AI sign-ins are saved encrypted**, locked to your Windows account, so a copy of your app folder is useless on another PC (on Linux that takes a keyring like GNOME's or KDE's, which most desktops have; on a Mac they're only as safe as your Mac account). Closing the app doesn't sign you out. You'll only need to sign in again if you move your app data to another PC or Windows account yourself.
- **The programs you write run on your PC**, just like when you press F5 in Visual Studio. They're built with Visual Studio's own compiler (or `g++` / `clang++` on Linux and Mac), nothing gets downloaded for them, and any program still running stops when you close the app. A CHECK gives each run 4 seconds at most.
- **The study key blocker doesn't record anything.** It only swallows the Windows key, Alt+Tab, Alt+Esc, Alt+F4, Alt+Space and Ctrl+Esc, and stops as soon as the study session ends. Some antivirus programs might still flag it because it hooks the keyboard. That's a false alarm.

**Good to know**

- **What goes online:** when the tagger looks up a song, its title and artist go to iTunes or MusicBrainz, and covers come from the Cover Art Archive. With lyric downloads on, the title, artist, album and length of the songs you play go to LRCLIB. The AI tab talks to claude.ai, chatgpt.com and gemini.google.com, like the websites do (each only once you open it). With the Spotify tab on, Spotify's page comes from Spotify, and the first time Widevine comes from Google. Your code is compiled on your PC and never leaves it, unless you press ASK and then send what it pasted. When the app opens, it asks GitHub which version is the newest (nothing about you goes along, and you can turn it off). Your username, library, playlists, listening stats, notes, study log and code never leave your PC otherwise.
- **Never, ever run a copy that didn't come from [my official repo](https://github.com/M33RK4/aperture-education).** The app isn't signed, so your PC can't tell a real copy from one somebody changed.
- **Keep it updated.** The app tells you when there's a newer version. It comes with its own copy of Chrome's engine (it's what plays your music and draws the screens), and newer versions of the app bring a newer one with its security fixes.
- **Need out of a strict study session in an emergency?** Ctrl+Alt+Del always works on Windows: sign out or restart from there. On a Mac, hold the power button. The session picks up where it left off the next time you open the app.

---

## Credits

- **Portal, Portal 2, Aperture Science and the Aperture logo** belong to **Valve Corporation**. I'm just a fan. The logo and the terminal look are used here out of love for the game, in a free personal project.
- **Song info** comes from the **iTunes Search API**, with **MusicBrainz** and the **Cover Art Archive** as backup.
- **Lyrics** come from the song's own file, or from [LRCLIB](https://lrclib.net).
- **Font:** [Archivo](https://fonts.google.com/specimen/Archivo) by Omnibus-Type, used under the SIL Open Font License.
- Built with Electron and Node.js.

The cake is a lie, but the tags are accurate. :D

---

<details>
<summary>For the nerdy: building it yourself</summary>

You need Node.js 22.2 or newer. In this folder:

```
npm install
npm start           # run the app
npm run dist        # build the .exe files into dist/ (on Windows)
npm run dist:linux  # build the .deb and the .tar.gz into dist/ (works on Windows too)
npm run dist:mac    # build the two Mac zips into dist/ (works on Windows too)
```

Tagged copies are written to `%TEMP%\aperture-tunes` while the app runs. Your username, settings, playlists and queue are kept in `%APPDATA%\Aperture Education\profile.json`, and the library index, cover cache, downloaded lyrics and song loudness measurements next to them. Your listening history is in the normal Aperture Tunes' folder, `%APPDATA%\Aperture Tunes\stats.json`, because the two apps share it. Your C++ files are in `%APPDATA%\Aperture Education\cpp` (`files` for your own, `course` for the lessons, `exam` for the tests, `deleted` for what you deleted), and programs get built in `%TEMP%\aperture-cpp`.

On Linux it's all in `~/.config/Aperture Education`, and on a Mac in `~/Library/Application Support/Aperture Education` (programs get built in its `cpp/build`).

The course is one text file, `public/course.txt`, and the tests are in `public/exams.txt` (what gets graded, and for how many points, is in `public/exam.js`).

</details>
