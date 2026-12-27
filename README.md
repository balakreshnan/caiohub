# CAIO Hub

A field guide and peer network for Chief AI Officers and enterprise AI leaders. The 32 searchable resources include 13 guides, templates, and tools alongside six [Medium articles](https://medium.com/@balabala76), six [Substack articles](https://substack.com/@balamuruganbalakreshnan), and seven [YouTube videos](https://www.youtube.com/@balakreshnan) by Balamurugan Balakreshnan.

[Desktop preview](docs/desktop.webp) · [Mobile preview](docs/mobile.webp) · [Read & Watch preview](docs/read-watch.webp) · [Medium reading list](docs/medium.webp)

[CAIO Network](docs/network.webp) · [Mobile network](docs/network-mobile.webp) · [Sample maturity report](docs/maturity.webp)

[Organizer dashboard](docs/organizer.webp) · [Email verification](docs/verification.webp) · [Step-by-step Supabase setup](docs/network.md)

![CAIO Hub home page with illustrated mountain landscape and featured resources](docs/desktop.webp)

## Review locally

Open [public/index.html](public/index.html) in a browser with JavaScript enabled. The preview includes its own fonts and illustrations. No package installation or build step is required.

1. Choose **Join the CAIO Network** → **Apply to join**. Select **Fill example**, tick the preview checkbox, and choose **Send verification code**. Use the sample code and select **Verify & submit**.
2. Pick **Review test request** to approve, decline, or reopen the request. **Load examples** adds six fictitious entries to the dashboard. Try **Preview emails**, **Export CSV**, and **Sign out** to see the provider buttons. Check the decision under **My requests** in the same tab. **Clear sample data** empties the test queue.
3. Register for an executive roundtable. Each topic has its own agenda, preparatory reading, and registration list. Dates remain open until scheduled.
4. Open **CAIO Spotlight** to read three executive profiles and the original interviews. Each includes a question for your team and a related resource.
5. Take **AI maturity**. Ten questions produce scores for five areas, links to relevant resources, and a downloadable 90-day plan. You can revisit or clear your answers.

## Resource library

- **Start here** walks through a sequence of seven resources for a new CAIO.
- **Read & Watch** opens with the AI Center of Excellence article and companion video. Explore the full Medium reading list at `/#library?q=Medium&format=Article` or scroll through the Substack and YouTube pairs. The article and video links open the original publication in a new tab.
- Press **Ctrl+K**, **⌘K**, or **/** to search. The library also supports topic and format filters.
- **Tools** includes the maturity assessment, prioritization matrix with CSV export, readiness checklist with a downloadable review, and pilot value calculator.
- Edit a template in the browser, then copy it, download the text, or use the print control to save a PDF.

## Data and persistence

Bookmarks, prioritization data, maturity answers, and readiness checks use local storage for the current browser and origin. Template edits and calculator inputs reset when the reader leaves the resource. The calculator uses example inputs and US dollars.

Local files and Vercel Preview use a sample queue in tab storage. The connected server at `http://localhost:4191` and Vercel Production use [api/network.js](api/network.js) with Supabase after setup. Live verification codes use Supabase Auth and custom SMTP. Resend handles applicant confirmations, organizer alerts, and approval emails. The browser remembers private request lookup codes. [api/auth.js](api/auth.js) handles Google and Microsoft sign-in for designated organizers.

## Publish with Vercel

Follow the [network setup guide](docs/network.md) before accepting real requests. The [Vercel configuration](vercel.json) serves `public` with Node.js functions in `api`. Use Node 22+ and install the locked dependencies with `pnpm install --frozen-lockfile`. Keep the repository root as the project root and leave the build command empty. Production forms stay unavailable until the server has its configuration. Reading, tools, and interviews work independently.

To check the deployment, open `/#library/governance`, bookmark a resource, and refresh. Then compare two pilots at `/#resource/prioritizer` and export the results.

## Edit the site

- [public/library.js](public/library.js) contains the topics and content. The first three entries supply the illustrated homepage cards. Keep resource IDs stable to preserve links and bookmarks.
- The `selections` array in that file is curated manually. Each entry has a discussion question, a link to a companion guide, a Medium or Substack post, and a YouTube video ID and duration. The first pair appears on the homepage. Add standalone Medium articles to `furtherReading` with the author’s article slug, topic, reading time, title, short summary, and related resource ID. Profile links lead to the full, current collections.
- [public/app.js](public/app.js) handles navigation, filtering, search, bookmarks, and templates.
- [public/tools.js](public/tools.js) and [public/maturity.js](public/maturity.js) implement the interactive tools.
- [public/network-data.js](public/network-data.js) holds groups, events, and shared validation. [public/network.js](public/network.js) renders profiles and network pages. [public/requests.js](public/requests.js) handles applications, status checks, and organizer review.
- [public/styles.css](public/styles.css) and [public/network.css](public/network.css) define the responsive layouts and print styles.
- [public/art](public/art) contains the logo and illustrations. [public/fonts](public/fonts) contains DM Sans and Newsreader from Fontsource and the accompanying SIL Open Font Licenses.
