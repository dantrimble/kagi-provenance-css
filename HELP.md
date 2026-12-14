# Kagi Provenance CSS: Help

Kagi Provenance is a theme for [Kagi](https://kagi.com) search. You tell it which sites you trust and which you don't. It turns those lists into one block of custom CSS, and you paste that into Kagi. Your results then show where they come from, at a glance:

- **Primary sources** (governments, standards bodies, official documentation) get a gold title and a PRIMARY tag.
- **Content farms** are tagged SLOP and faded.
- **Review and deal sites** are tagged AFFILIATE and faded.
- **Social networks** are tagged SOCIAL and shown in gray.

## Why CSS?

Kagi lets you restyle its pages with custom CSS (Settings › Appearance › Custom CSS). It doesn't run scripts or extensions there, so everything the theme does, it does with CSS selectors alone. That means:

- **Nothing leaves your browser.** The theme sends no requests and collects no data.
- **It can only style what Kagi already puts on the page.** It can recolour, reorder, tag and hide things, but it can't add new results or new data.
- **It's exact.** A site lands in a tier because its address matches an entry on your list. There's no scoring and no AI.

## Getting started

1. Open the builder (see Running the builder, below).
2. The lists start with a set of defaults: government and education suffixes, standards bodies, official documentation sites, known content farms, affiliate patterns and the big social networks. Add, remove or change entries to suit you (see below). Press **Save** (or ⌘S / Ctrl+S) to keep your changes in this browser. **Revert** goes back to what you last saved.
3. Click **Copy** under Generated CSS.
4. In Kagi, go to Settings › Appearance › Custom CSS, paste, and save.

Whenever you change a list, copy and paste again. Kagi only knows about the CSS you've pasted into it.

## Running the builder

The builder is a single web page, `index.html`, with three small files beside it. Nothing to install, no build step, no server required.

- **Simplest: open the file.** Download the repo (Code › Download ZIP on GitHub), unzip it, and double-click `index.html`. Everything works except the bookmarklet.
- **To use the bookmarklet, serve the folder over http.** Browsers won't let a web page open a file on your disk, so the bookmarklet needs the builder at an http(s) address. From the folder, run `python3 -m http.server 8000` and open `http://localhost:8000`. Or put the folder on any static host you like: GitHub Pages, Cloudflare Pages, Netlify or your own server.
- **Your lists belong to the address you open the builder from.** Lists saved while opening the file directly won't appear when you open it at `http://localhost:8000`, and the reverse. Use Export and Import to move them.

## The lists

There are four tiers. Each has a list of **domains** and a list of **patterns**. The primary tier also has a list of **suffixes**.

| Tier | What it does | Typical entries |
|---|---|---|
| **Primary** | Gold title, PRIMARY tag, never faded. Can appear in the top-3 cards. | `.gov`, `.edu`, `ietf.org`, `developer.mozilla.org` |
| **Slop** | SLOP tag, faded. Never in the top-3 cards. | Content farms, scraper and spam sites |
| **Affiliate** | AFFILIATE tag, faded. Never in the top-3 cards. | Review and deal sites, `/best-` and `?tag=` URLs |
| **Social** | SOCIAL tag, gray title and snippet, not faded. Never in the top-3 cards. | `facebook.com`, `x.com`, `linkedin.com` |

If a result matches more than one tier, the strongest wins: **primary, then slop, then affiliate, then social**.

### The three kinds of entry

- **Domains** match the site and all its subdomains. `arxiv.org` also matches `export.arxiv.org`. You can paste a full URL: the builder strips the scheme, `www.` and the path when it saves.
- **Suffixes** (primary only) match the end of the domain. `.gov` matches every US government site, and `.gov.uk` every UK one.
- **Patterns** match any part of the address, as plain text. `/best-` catches "best of" listicles on any site, and `?tag=` catches Amazon affiliate links. Patterns are powerful but blunt, so test them with the URL tester before you rely on them.

There's one entry per line. A line starting with `#` is a comment and is ignored.

## Quick add

Pick a list, type or paste a site, and press **Add**. The entry is cleaned up the same way as the lists, and it's skipped if it's already there.

## The bookmarklet

Drag the **+ Kagi Provenance** link to your bookmarks bar. When you're on a site you want to classify, click it. It opens the builder with that site's domain already in Quick add and in the URL tester. Choose a list and press Add. The bookmarklet never saves anything by itself.

**The bookmarklet needs the builder at an http(s) address.** Browsers don't let a web page open a file on your computer, so if you open `index.html` straight from disk, the bookmarklet can't reach it, and the builder shows a note in its place. Serve the folder instead: run `python3 -m http.server 8000` in it and open `http://localhost:8000`, or put it on any static host. Then drag the bookmarklet from that page. See Running the builder, above.

## URL tester

Paste any web address to see which tier it lands in and the exact entry that matched. It applies the same rules as the CSS, so if the tester says SLOP, Kagi will show SLOP. It accepts addresses in any common form: with or without `https://` or `www.`, and with paths and query strings.

## Generated CSS

This box shows the CSS built from your lists. It updates as you type, and **Copy** puts exactly what's in the box on your clipboard.

**Minify to condense CSS size** (on by default) removes the spacing and comments: the same CSS, readable by browsers rather than people, and several thousand characters smaller. With the default lists, the readable version is just over Kagi's limit, so leave Minify on unless you want to read or edit the CSS by hand.

The meter shows the size against **Kagi's limit of 40,000 characters**. Copy is disabled above the limit, and a warning appears at 36,000. Browsers send each line break as two characters, so the meter counts them that way, which is another reason the readable version runs larger. Every entry costs characters: a domain costs roughly 100, because it appears twice, once in its tier's rule and once in the rule that keeps it out of the top-3 cards. A long slop list is usually what fills the budget.

## What the theme changes

Besides the tiers, the theme restyles Kagi's pages:

- **Masthead.** A full-width band behind the search box and tabs, with a rule underneath.
- **Tabs.** "All" becomes "Web". Images, Videos and Maps follow it. Everything else goes in a **More ▾** dropdown, and Kagi's ⋮ menu becomes **Advanced ▾**, both at the right. The share link sits beside them.
- **Filters.** Options, Time, Order By and Country sit in a panel, with Lenses hidden.
- **Top-3 cards.** The first three results that aren't slop, affiliate or social appear as cards across the top, tinted with each site's colours.
- **Results.** The URL sits above a larger, bold title. Repeat results from the same site collapse to "▸ N more from this site", and expand when you point at them.
- **Web shows web results only.** Kagi's inline Images, Videos, News and similar blocks are hidden. Kagi › Settings › Search Widgets is the real switch for these, if you'd rather turn them off there.
- **Homepage.** The same masthead, tabs and filters, with Search Options always open.
- **Dark mode and phones.** The theme follows Kagi's light and dark themes. On phones, the cards stack and the tabs scroll sideways.

## Your lists are stored in this browser

The builder has no server and no account. **Save** keeps your lists in this browser's local storage, and the builder warns you if you try to leave with unsaved changes. Use **Export** to save them as a file, and **Import** to load them in another browser or after clearing your data.

## Limits

The theme depends on the class names on Kagi's pages. Kagi can change them at any time, and when it does, parts of the theme may stop working until the generator is updated. That's true of any custom Kagi theme.

## Going past 40,000 characters (not built in)

Kagi caps the Custom CSS box at 40,000 characters, and every list entry costs about 100. There's a way past the cap that this builder **doesn't** offer, but you can set it up yourself.

**How it works.** Instead of pasting the whole theme into Kagi, you paste one line that tells the browser to load the theme from somewhere else:

    @import url("https://storage.googleapis.com/YOUR-BUCKET/kagi.css");

Kagi's limit applies only to what's in the box, so the file it loads can be any size.

**Why Google Cloud Storage.** A browser loads a stylesheet only from the servers a site allows. Kagi's security policy (its `style-src`) allows its own servers and Google's (`*.googleapis.com`), which includes Google Cloud Storage. A file on your own website or most other hosts would be blocked. This was checked on 13 December 2026. Kagi can change the policy at any time, and if it does, the theme quietly stops loading.

**What you'd need to do.**
1. In Google Cloud, create a bucket and make one object, `kagi.css`, publicly readable. Google Cloud requires a billing account, but a single small file fits in the free tier.
2. Upload the CSS from this builder as that object, with content type `text/css`. A short cache lifetime (a few minutes) means updates show up quickly.
3. Paste the `@import` line above, with your bucket name, as the **first line** of Kagi's Custom CSS.
4. Every time you change your lists, upload the new CSS again. The builder can't do this for you.

**Trade-offs.**
- Your lists become public. Anyone with the URL can read the file.
- Google sees a request each time a Kagi page loads the file (only when it isn't cached). Kagi's referrer policy sends Google only "kagi.com", not your searches, but Google still sees your IP address.
- It depends on Kagi continuing to allow `*.googleapis.com` in its policy.

## License

Public domain, under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Use it, change it and share it, with no permission or credit needed.
