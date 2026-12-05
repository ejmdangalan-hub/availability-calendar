# Gather availability calendar

A small shared availability calendar for November and December 2026 and January 2027. Visitors enter their name and select morning, afternoon, evening, or whole-day availability. Multiple individual time slots can be selected on a date; whole day replaces those selections.

Select multiple dates, choose their time slots, and apply them. Repeat for other dates with different times; selections can span months. Applying times replaces previous times for the selected dates. Select dates and use **Remove times from selected dates** to remove their availability before submitting.

The group calendar is linked from the top of the page and shows the submitted names and time slots. **There is no password: anyone with the site or calendar link can view all submissions.** Each send creates a new submission; people who submit twice appear twice. There is no edit or delete button.

## Deploy on Netlify

1. Put the contents of this folder in a Git repository, then connect that repository to a new Netlify project. If this folder is inside a larger repository, set the project's base directory to `availability-calendar`.
2. Deploy using the included `netlify.toml`. Netlify installs the `@netlify/blobs` dependency and deploys the function automatically; no additional database or environment variables are needed.
3. Share the site URL to collect availability. Use the **View group calendar** link to see responses.

Use a Git-connected deploy or the Netlify CLI, not a simple drag-and-drop of the `public` folder: the serverless function and its dependency must also be deployed. Netlify Blobs stores submissions for the site across redeploys. The site uses Netlify Functions and Blobs, so usage is subject to your Netlify plan's limits.

For local development, install Node.js 22.12 or newer and run `npm install`, then use `npx netlify dev` with the project linked to a Netlify site. A plain static server can display the interface but cannot save or retrieve submissions.

## Local mock preview

Run `npm run preview:mock` from this folder, then open `http://127.0.0.1:18743/`. This preview needs Node.js but does not require Netlify, an account, or installed dependencies. Responses are kept only in the preview server's memory and disappear when it stops; they are not sent to Netlify. The mock is for trying the interface, not testing Netlify storage or production validation.

Submissions can be inspected or deleted in the Netlify Blobs UI, in the `availability-2026-2027` store. Store access requires the Netlify project account.
