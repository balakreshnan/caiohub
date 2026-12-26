# CAIO Hub

A field guide for Chief AI Officers and enterprise AI leaders. The 31 searchable resources include 12 guides, templates, and tools alongside six [Medium articles](https://medium.com/@balabala76), six [Substack articles](https://substack.com/@balamuruganbalakreshnan), and seven [YouTube videos](https://www.youtube.com/@balakreshnan) by Balamurugan Balakreshnan.

[Desktop preview](docs/desktop.webp) · [Mobile preview](docs/mobile.webp) · [Read & Watch preview](docs/read-watch.webp) · [Medium reading list](docs/medium.webp)

![CAIO Hub home page with illustrated mountain landscape and featured resources](docs/desktop.webp)

## Review locally

Open [public/index.html](public/index.html) in a browser with JavaScript enabled. The site is static and includes its own fonts and illustrations. No package installation or build step is required.

- **Start here** walks through a sequence of seven resources for a new CAIO.
- **Read & Watch** opens with the AI Center of Excellence article and companion video. Explore the full Medium reading list at `/#library?q=Medium&format=Article` or scroll through the Substack and YouTube pairs. The article and video links open the original publication in a new tab.
- Press **Ctrl+K**, **⌘K**, or **/** to search. The library also supports topic and format filters.
- **Tools** includes a prioritization matrix with CSV export, a readiness checklist with a downloadable review, and a pilot value calculator.
- Edit a template in the browser, then copy it, download the text, or use the print control to save a PDF.

## Data and persistence

The site has no backend, tracking scripts, accounts, or external API calls. Bookmarks, prioritization data, and readiness checks use local storage for the current browser and origin. A local preview and a deployed site have separate storage. Template edits and calculator inputs reset when the reader leaves the resource. The calculator uses example inputs and US dollars.

## Publish with Vercel

After review, merge the site branch into the branch you want to deploy. Import the GitHub repository into Vercel with the project root set to the repository root. The included [vercel.json](vercel.json) selects the static `public` output directory. Leave the build command empty. The site needs no environment variables.

To check the deployment, open `/#library/governance`, bookmark a resource, and refresh. Then compare two pilots at `/#resource/prioritizer` and export the results.

## Edit the site

- [public/library.js](public/library.js) contains the topics and content. The first three entries supply the illustrated homepage cards. Keep resource IDs stable to preserve links and bookmarks.
- The `selections` array in that file is curated manually. Each entry has a discussion question, a link to a companion guide, a Medium or Substack post, and a YouTube video ID and duration. The first pair appears on the homepage. Add standalone Medium articles to `furtherReading` with the author’s article slug, topic, reading time, title, short summary, and related resource ID. Profile links lead to the full, current collections.
- [public/app.js](public/app.js) handles navigation, filtering, search, bookmarks, and templates.
- [public/tools.js](public/tools.js) implements the three interactive tools.
- [public/styles.css](public/styles.css) defines the responsive layouts and print styles.
- [public/art](public/art) contains the logo and illustrations. [public/fonts](public/fonts) contains DM Sans and Newsreader from Fontsource and the accompanying SIL Open Font Licenses.
