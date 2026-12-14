# Kagi Provenance CSS

A clean theme and CSS generator for [Kagi](https://kagi.com) search that shows which results you should care about and fades content farms and slop into the background.

- **Primary sources** get a gold title and a PRIMARY tag.
- **Content farms** are tagged SLOP and faded.
- **Review and deal sites** are tagged AFFILIATE and faded.
- **Social networks** are tagged SOCIAL and shown in gray.
- Top 3 results are highlighted and separated from the rest of the list
- The generator is an HTML/JS page that lets you manage the domains and pattern matching that classify sites as above.

It also redesigns the results page and the homepage: a clean masthead, the tabs you use up front with the rest in a More menu, a filter panel, the top three trustworthy results as cards, and collapsed repeat results.

It's pure CSS. Nothing runs, nothing is sent anywhere, and nothing is scored by AI. You decide what's trusted.

**To use it:** download this repo, open `index.html` in your browser, adjust the lists, copy the CSS, and paste it into Kagi › Settings › Appearance › Custom CSS. Nothing to install.

How it works and what each part of the builder does: **[HELP.md](HELP.md)**.

## Why I made this

[Kagi](https://kagi.com) is my favorite search engine and the default in every browser I use, even the [Pelorus Search](https://www.pelorussearch.app) app I build. One of its most useful features is custom CSS for both the home page and SERPs (search engine results page) because it gives you a lot of flexibility to render the results in ways specific to your own search process. I wanted the results to tell me at a quick glance which ones I can trust, which ones I've been to before, and which ones I am more likely going to want to ignore. So I built this Kagi theme I called Provenance; it is free for public use.

— Dan Trimble

*Kagi Provenance is an independent project. It is not made or endorsed by Kagi.*

## License

Public domain under [CC0 1.0](LICENSE). No rights reserved.
