# Using Humbler

1. **Log in** in the right-hand pane. Use email and password; Google/Facebook
   sign-in pop-ups generally refuse to run inside embedded browsers. The pill
   at the top turns green once you're logged in.
2. **Sync** pages through your library on the new site, newest first, and
   stops once it reaches items it already has. If a bundle page or Choice
   month is open, Sync re-reads that purchase first, so keys you revealed
   on Humble's site for it show up even though it isn't new. **Full
   refresh** re-fetches everything. (See [How Humbler talks to Humble](humble-api.md). The first sync of a large
   library takes a minute or two, with polite pauses between pages.)
3. **Keys tab**, laid out like the old humblebundle.com keys page. It shows
   every key by default (50 per page, newest first); filter by status to
   narrow it down.
   - Each key has a status: unrevealed ("Reveal your Steam key" box),
     revealed, **gifted**, redeem link, expired, or **sold out** (Humble ran
     out of keys before you revealed it). Sold-out keys get their own filter,
     a ⚠ count in the summary, a warning on the key with a link to Humble
     support, and a badge on their bundle and Choice month. Keys that
     expire within 30 days are flagged, and "Expiring soon" filters to them.
   - Keys **Humble redeems to your account itself** (keyless Epic, GOG and
     Battle.net items, Ubisoft direct activations) show as "✓ Redeemed to
     your Epic Games Store account" and count as redeemed on that platform
     automatically. The code Humble returns when you redeem one is kept
     (shown small, with Copy) and logged like any revealed key.
   - Every key, download and product has a **Humble page** link that opens
     it on Humble (right): the item's own page for new-site items, the
     purchase for older ones.
     Redemption instructions show under the key, and their links (e.g.
     Humble's support articles) open in your browser, never in Humbler.
   - **Revealing a new-site key**: "Reveal your … key" (two clicks) or
     **Reveal selected** reveals it through the same request Humble's own
     Reveal button sends. You can also reveal it on Humble (right), and
     **it appears in Humbler within a second or two, no Sync needed**. Humbler watches the responses the
     site gets: the reveal action's own reply (`{success, key}`, matched to
     the item by the id it was sent with), any key data the site loads
     (reveals, gifting), and a re-check of an item you opened after the
     site acts on it. This works however you got to the item. Every key picked up
     this way is written to `data/revealed-keys.jsonl` straight away, and a
     key in that log always shows as revealed, whatever the cache says.
   - **Redeem** opens the store in your browser: Steam's activation page
     with the key already filled in, GOG's redeem page with the key in the
     link, or Epic's redeem page. When you come back to Humbler it asks
     **"Did you redeem it?"** and remembers your answer
     (`data/redeemed.json`). The key then shows "✓ Redeemed on Steam", with
     undo, and **Revealed, not redeemed** filters to what's left. You can
     also mark a key yourself, or several: select them (**Select all** on a
     bundle or Choice page) and **Mark as redeemed**. It takes the revealed
     ones that aren't marked yet and leaves them selected, so **Mark as not
     redeemed** undoes it.
   - **Reveal** asks for two clicks, and that is deliberate: revealing claims
     the key to your account and removes the option to gift it. Select several
     and use **Reveal selected** to do them in a throttled batch. Bundle
     pages and Choice months have the same: every key has a checkbox
     (**Select all**, **Select unrevealed**, **Clear**); **Reveal selected**
     reveals the ticked keys that aren't revealed yet, and **Export…**
     exports just the ticked keys when any are ticked (on the Keys tab too).
   - **Copy revealed** copies `Game: KEY` lines for the current view.
   - **Export…** is on every view with keys (Keys, the Bundles list and each
     bundle, the Choice index and each month, Library) and opens the export
     window for the keys that view shows, after its search and filters.
     Narrow it further with **platform** chips (Steam, Epic, GOG, ...; Unreal
     Engine asset keys count as Epic), **key state** chips (revealed and not
     redeemed, marked redeemed, redeemed by Humble, unrevealed, expiring soon,
     gifted, expired, sold out; "usable" by default), a search and a sort.
     Then, in either mode, the result appears in the window to **Copy** or
     **Save to file…**:
     - **Key list**: the keys joined by any separator (comma + space by
       default, or comma, new line, semicolon, tab, space, your own), each
       entry from a template (`{key}`, `{name}: {key}`, a redeem link, or your
       own with `{key} {name} {platform} {bundle} {status} {type} {expiry}
       {redeem}`), optionally grouped by bundle or platform, duplicates
       skipped.
     - **Data**: CSV, TSV (pastes straight into a spreadsheet), a Markdown
       table or JSON, with the columns you pick (every field Humbler has,
       including purchase date and price, redeem state and Humble's raw
       details), or **JSON, everything**: grouped by bundle, with each
       bundle's purchase, every key with all its data, and its library items
       and files.
     Your choices are remembered for next time.
4. **Downloads tab** lists every file across every bundle. Filter by bundle,
   platform (windows / mac / linux / ebook / audio / …), or format
   (PDF / EPUB / MOBI / …), then **Download selected** or **Download all shown**.
   - Humble's 2026 library listing doesn't include files, so Sync reads
     the file lists (names, sizes, checksums) from your purchase pages.
     Download links aren't part of those: Humbler asks Humble for one when
     a file's download starts, the way the site's Download button does,
     and reuses it for the item's other files until it expires. The Status
     column says which files have a link (**link ready · until 14:32**),
     which have an expired one, and which get one when they start
     (**no link yet · fetched on download**); the toolbar counts them.
   - A downloading file shows what it's doing (getting the link, checking a
     partial file to resume it, connecting, then %), the size so far, speed,
     time left and a progress bar. **Download selected** shows how many
     files and how much it will fetch.
   - Every download is checked against Humble's checksum. Humble often
     re-uploads files without updating their listed size and checksum, so a
     mismatch keeps the file with a warning (**checksum differs** next to
     it, and in the log) rather than deleting it. A zip is then checked
     entry by entry (each file in it against its own CRC), and only an
     archive that's provably broken is deleted, so a retry fetches a clean
     copy. The size a file was saved at is remembered, so the folder scan
     doesn't call it an older version.
   - **Download folders** (☰ menu): list every folder that holds Humble
     downloads, and pick the default one new downloads go to. Humbler scans
     them (names only, 3 levels into each bundle folder; ~1s for 100k
     files) and works out what you already have:
     - bundle folders are matched to bundles by name, loosely ("Cyberpunk"
       = "Humble RPG Book Bundle: Cyberpunk by R. Talsorian"); folders it
       can't place are listed so you can link them to a bundle by hand (or
       mark them "not a bundle");
     - files are found by Humble's file name, by the Humble Bundle
       Downloader extension's `Title - Publisher.ext` naming
       (`HumbleBundle/<Bundle>/<format>/…`), or as an extracted folder named
       after the archive or product; a same-named file of a different size
       is flagged;
     - files found count as downloaded; bundles show "N of M files on disk"
     - a complete file of another size is an "older version" (Humble updated
       it since); in folders the downloader extension made, leftover files
       are paired with the bundle's renamed items by title. An incomplete
       zip shows "size differs" (likely an unfinished download)
       with their folders, and Bundles can filter to "With a folder on disk"
       or "Missing files";
     - new downloads for a bundle that already has a folder go into that
       folder; otherwise into the default folder.
   - Files go to `<download folder>/<bundle>/<product>/<file>`. Change the
     folder with **Change…**. The naming dropdown switches between Humble's
     own file names (`thegreatbook_v2.pdf`) and readable ones
     (`The Great Book - Publisher.pdf`, as Humble Bundle Downloader does).
     Files you already downloaded under the other scheme still count as
     downloaded.
   - Resumable: cancel or quit at any point, and the `.part` file continues
     from where it stopped next time (HTTP Range).
   - Verified: every file is checked against Humble's MD5/SHA-1 before it's
     kept. A mismatch deletes the partial file and reports a failure.
   - **Hide duplicates** hides files whose checksum matches a file in an
     older bundle, so a book you got in three bundles is downloaded once.
   - Humble's download links are signed and expire. If an order's cached
     links are older than `URL_MAX_AGE_MINUTES`, or the CDN says 403/404,
     Humbler re-fetches that order for fresh links and retries once.
5. **Library tab** lists everything you own, the same list Humble Librarian
   built. It covers every product in every order, including "links only"
   items that have no file and no key (redeem codes, external sites,
   instructions). Each entry shows publisher, icon, bundle, purchase date and
   amount paid, plus links to Steam, the product's site, any redeem links, and
   the order on Humble.
   - **Mark owned on Humble pages** highlights, in green, things you already
     own on Humble's store, bundle and Choice pages in the right-hand pane. It
     matches titles rather than one page layout, so it keeps working through
     redesigns.
6. **Bundles tab**: every bundle you own, as a list. Each row shows the
   bundle's icon, its counts, when you bought it and what you paid, and a
   **deadline**: the soonest "redeem by" date among keys you haven't
   revealed yet, red within 30 days. You can search; sort by most recent,
   A-Z, most unrevealed keys, or **deadline soonest**; and filter to bundles
   with unrevealed keys, with a redeem deadline, with sold-out or expired
   keys, or with downloads; and pick a **type**: Humble Choice, Games,
   Software or Books (from Humble's product names where Humbler has them,
   otherwise from the bundle's name and what's in it). Opening one shows a **bundle page**
   like the old `/downloads?key=` page: the bundle's keys, then its
   downloads, with platform tabs (Windows / Mac / Linux / eBook …), a
   "Download all" button, and a button per format with its size (✓ once
   downloaded; click to show the file).
   - **Icons, purchase dates and prices** come from your orders. **Sync**
     fetches them from Humble's Purchases page after the library, page by
     page from inside your logged-in session. Humbler also picks them up
     passively as you browse. Only those fields are kept
     (`data/orders-v2.json`), never your email, address or payment details.
     Orders from before Humble's new store may not be listed; those bundles
     keep placeholder tiles. Key deadlines come from the keys themselves,
     so they work for every bundle.
   - You never need to page through the library or Purchases by hand.
     Sync does both.
7. **Choice tab**: Humble's 2026 redesign removed the Choice pages, so
   Humbler rebuilds them.
   - **Month index**: every Choice month in your library (bundles named
     "&lt;Month&gt; Humble Choice"), the empty month groups Humble lists, and the
     current month as shown on your library page. Search by month or game
     title (matching games are listed on the card); sort by most recent,
     oldest, most unrevealed keys or deadline soonest; filter to months with
     unrevealed keys, a deadline, sold-out keys, expired keys, games not in
     your library, or downloads.
   - **Month page**: the old game grid. Each game shows its key (reveal,
     redeem, redeemed state) and downloads. Games of the current month that
     aren't in your library yet are marked "Not in your library yet", with a
     link to claim them. The library page only provides images for the
     current month; other games get placeholder tiles.
8. **Wishlists tab**: compare Steam wishlists with what you own. Add your
   own profile to find games you've wishlisted that you already have a key
   for, or a friend's to see which of your spare keys they'd want.
   - Paste a profile or wishlist link (`steamcommunity.com/id/…`,
     `/profiles/…`, `store.steampowered.com/wishlist/…`), a SteamID64, a
     friend code or a custom URL name. The wishlist must be public (on
     Steam: Edit Profile → Privacy Settings → Game details: Public); a
     private one looks empty, and Steam doesn't say which it is.
   - Humbler asks Steam's public API directly (no API key, no login, nothing
     sent to Humble). Wishlists are fetched when added, with **Refresh**,
     and at startup when older than 12 hours. Game names are cached in
     `data/wishlists.json`.
   - Each game shows what you have for it: your keys with their platform
     and state (**unrevealed**, **revealed, not redeemed**, redeemed,
     gifted, expired…) and DRM-free downloads. Click one to open its bundle.
     Humble's data has no Steam app ids, so games are matched by title:
     exactly (ignoring case, punctuation and ™), or as a **likely** match
     (marked `~`) when the titles differ only by edition words
     ("Deluxe Edition", "(Steam)", "- Complete Edition", a leading "The").
   - Show **keys you could give or redeem** (the default), **anything in
     your library**, or **the whole wishlist**; **Everyone** puts every
     wishlist together, with who wants each game. **Export…** exports the
     spare keys shown.
10. **On Sale tab**: every bundle Humble is selling right now, with what
   you already have marked, like Humble Librarian did.
   - Each item is **green** when it's already yours: in your Humble library
     (a key you still hold, or a download), or on your Steam account (My
     Steam). **♥** marks one on a Steam wishlist (yours first, then
     friends'; click to see it there), and the rest are **new to you**.
     Keys you gifted, or that expired or sold out, don't count as having it.
   - Laid out like Humble's own bundles page: **Games / Books / Software**
     (or All) along the top, and a grid of bundle tiles, each with its time
     left, price, how many items are new to you, yours, and wishlisted, and
     a bar for how much is already yours (a bundle that's all yours is
     outlined green). Click one for its page: each tier's price and items,
     and how much is new to you up to that tier; back/forward work as on
     the other pages. **Out of keys** marks items Humble has run out of.
   - Filter by what's in it (something new to you, on a wishlist, on your
     own wishlist, something you have);
     sort by **most new to you** (the default: bundles with games on your
     wishlist first), share new, ending soonest, newest or A-Z.
   - Every bundle counts down to its **exact** end, to the second ("2d
     04:12:09 left"; red in its last 3 days); its page gives the end date
     and time in your time zone. Key deadlines on your own bundles count
     down the same way in their last week.
   - **☆ Watch** a bundle (the star on its tile, by its price and item
     count, or on its page) to be notified 24 h, 3 h, 1 h and 10 min before
     it ends, and when it adds items.
   - **☆ Star a game** (the star by its name on a bundle's page) to be
     notified when it turns up in a bundle on sale, once per bundle (the
     bundles it's in when you star it don't count). Bundles with starred
     games say so ("★ 2 starred").
   - **★ Watching** lists your starred games, each with the bundles on sale
     that have it (tier and price) or "not in a bundle on sale now", then
     the bundles you watch or that have a starred game.
   - **♡ Add to Steam wishlist** on a Steam game you don't have puts it on
     your Steam wishlist (needs the Steam sign-in from My Steam; the game is
     found on Steam by its title, and nothing is added when no title
     matches). Your own wishlist is read from that sign-in too, so the ♥
     marks show it even when it's private.
   - **Notifications** (Settings → Notifications & Monitor Mode): Humbler
     checks Humble every 30 minutes while it runs and tells you about new
     bundles (only ones with a wishlisted game, by default; or all, or
     none), about bundles you watch, and about starred games turning up in
     a bundle. Click one to open the bundle.
     **Test notification** shows a sample. Windows shows them for an
     installed Humbler; running from source they may not appear.
   - **Monitor Mode**: closing the window keeps Humbler in the notification
     area (system tray), still checking Humble and finishing downloads.
     Click its icon to open it; its menu has Check Humble now, Monitor Mode
     and Quit. **Start with your computer** (installed copies) starts it
     there, hidden, when you sign in. Starting Humbler again shows the one
     already running.
   - Humbler reads Humble's public pages (`humblebundle.com/bundles` and
     each bundle's page, a second or so apart): at startup when older than
     12 hours, and with **Refresh** (bundle pages read in the last day are
     kept). Games match by Steam app id when Humble gives one, else by
     title, exactly or likely (`~`). Assets Humble sells again under another
     title ("Cyber Warfare - SFX PACK", now "Cyber Warfare") count as yours
     too: by Humble's own ids, by a key you have for that whole tier ("in
     your tier key"), or as a likely match (`~`) on the machine name or the
     same words in another order. Point at the mark to see what it matched.
     Other volumes, engines (Unity / Unreal) and makers aren't matched.
   - The Humble pane's own green marking (Settings → mark owned items) now
     marks games on your Steam account too.
   - The same marks show everywhere else a game does: **✓ on your Steam
     account** and **♥ on someone's wishlist** (click for their wishlist)
     under keys (Keys tab, bundle pages, Choice months), in the Library,
     and in the Wishlists tab. The Bundles list and Choice months show how
     much is on your Steam account ("80% on Steam") and how many spare keys
     someone wants; a bundle page says it at the top.
9. **My Steam tab**: your own Steam account next to your keys: which Steam
   keys you've redeemed there, and which bundles you've most likely
   redeemed all of.
   - Click **Sign in to Steam**: Steam's sign-in page opens in the pane on
     the right. Once you're in, Humbler fetches the games and DLC on your
     account by itself. Steam only shows what you own to you, signed in (a
     profile link isn't enough, unlike wishlists). The sign-in is kept in
     Humbler's own browser session, encrypted like your Humble login, and
     Humbler only reads Steam's list of what you own (the one the store
     uses for "In library"). Refreshed with **Refresh** and at startup when
     older than 12 hours; Steam's sign-in lasts a while, then **Sign in
     again** appears. **Sign out** removes Steam's cookies from Humbler and
     forgets the list.
   - **Bundles**: every bundle with Steam keys and how much of it is on
     your account (games and DLC its Steam keys are for), with what's
     missing. Show **all of it** (the default: bundles you've most likely
     redeemed completely), **most of it**, **some**, **none** or every
     bundle. Click one to open it. The Bundles tab shows the same as a
     flag on each bundle ("100% on Steam").
   - **Keys**: each Steam key as **redeemed on your account** (revealed, and
     the game is on your account), **on your account, key never revealed**
     (you have the game anyway: an unrevealed key is a spare to give),
     **revealed or gifted, not on your account**, or **unrevealed, not on
     your account**. **Export…** exports the keys shown. The Keys tab can
     filter by the first and third too, and each key says "On your Steam
     account" under it.
   - Matching is as for wishlists: by Steam app id when Humble gives one,
     else by title, exactly or **likely** (`~`, edition words ignored). A
     game on your account doesn't prove *this* key put it there (you may
     have bought it on Steam, or redeemed another copy).
11. **Back and forward** work like a browser: your **mouse's back/forward
   buttons** (or Alt+← / Alt+→) step through tabs, bundle pages and Choice
   months you've visited. Every list remembers its search, sort, filters
   and page (and the Bundles and Choice lists their scroll position): open
   a bundle, go back, and the list is as you left it, even after a restart.
   The **↺ Reset** button next to the filters puts them back to the
   defaults. In the Keys, Downloads and Library tables, **click a column
   header** to sort by it (again to reverse, a third time for the default
   order), and **drag a header's right edge** to resize the column: the
   table scrolls sideways when the columns are wider than the window, and
   a double-click on an edge goes back to the automatic widths. Both are
   remembered.
12. **Dark mode** is the default everywhere. The ☀ button in the top bar
   switches to light mode (☾ switches back), and the choice is remembered.
   **Settings** (☰ menu) gathers the options: theme, tab counts, whether
   changing pages scrolls the list back to the top (on by default),
   download folder and file naming, marking owned items on Humble's pages,
   and live scouting.
11. Anything else Humbler doesn't handle, such as gifting, still works in the
   right-hand pane. **Hide browser** gives the UI the full window.

## Staying logged in

Your login lives in `data/electron-userdata/`. Two things keep it there
across restarts:

- Logins often use *session cookies* (no expiry), and Chromium discards
  those when the app closes. Humbler gives Humble's session cookies a 30-day
  expiry (`SESSION_COOKIE_DAYS` in `.env`; set it to `0` to turn this off).
  Logging out on the site still deletes them.
- Cookies are written to disk about a second after any login change, and
  again on quit, so a crash or forced close can't lose a fresh login.

If you're still logged out after a restart, open the Scout & Log tab. Any
"Could not persist cookie" line there names the cookie involved.

To run a separate profile, or tests, without touching your real login, keys
or downloads, set `HUMBLER_DATA_DIR` to another folder before `npm start`.

