# Own press: a guided walkthrough

Use this when the person chooses own press: their site on free hosting, at their own domain. You guide; they tap. You can't create accounts, click, or see their screen, so work in small steps and ask for a screenshot whenever something looks different.

## Before you start

Say this in one message, then ask the first question:

> "This takes about 20 minutes, plus some waiting for the domain to connect. A laptop is easier than a phone for this part. I'll give you one step at a time. I'll never ask for your passwords or card details: you type those into the services yourself. If any screen looks different from what I describe, send me a screenshot."

Then ask: **"Do you already own a domain? If so, where did you buy it?"** Their answer picks the path:

| They say | Path |
| --- | --- |
| "No" | A: new domain from Cloudflare |
| GoDaddy, Squarespace (including old Google Domains), Namecheap, Wix or another company | B: bring the domain they have |
| "I'm not sure" | Ask them to search their email for the domain name plus "renewal" or "receipt"; the sender is the company |

Menus and labels change often. Describe what to look for ("a button that says something like Create"), not exact pixel positions, and trust their screenshot over this file.

As you go, add each step below to the proof sheet's press steps with its link, and mark it done when they confirm it. If the chat is lost mid-way, the sheet shows exactly where they stopped.

## Step 1 · A free Cloudflare account

1. Go to cloudflare.com and choose Sign up. The free plan is enough.
2. Verify the email address. This is the most common place people stall: check spam, and resend if it hasn't arrived in five minutes.

Confirm: "Can you see the Cloudflare dashboard?"

## Step 2 · Put the site online

Package the chosen proof as one zip (the page files, images and any assets, with `index.html` at the top level). Name it plainly, for example `mara-site.zip`.

1. In the dashboard, open **Workers & Pages**, then **Create**, then the option for **Pages**, then **Upload assets** or **Drag and drop your files**.
2. Name the project. The name becomes the address: `name.pages.dev`. Suggest their name or studio name, lowercase, with hyphens.
3. Drop in the zip, then **Deploy**.
4. Open the `name.pages.dev` link it shows.

Check it with them on their phone: the first screen, the photos, and the contact link or button. The site is now live. Everything after this is about the domain.

If the dashboard offers a newer "drag and drop" flow with a temporary preview to claim, it reaches the same result: follow it, then make sure the site is claimed into their account before moving on.

## Step 3, Path A · A new domain from Cloudflare

Cloudflare sells domains at cost and sets up the connection automatically, so there are no records to copy.

1. In the dashboard, open **Domain registration** (sometimes **Register domains**) and search for the name. Suggest two or three alternatives in case it's taken: with a middle name, with "studio", or a different ending such as `.studio` or `.co`.
2. Buy it. They enter contact and payment details themselves. Remind them: the registration details should be theirs, not anyone else's.
3. Go back to the Pages project, open **Custom domains**, choose **Set up a custom domain**, and enter the domain. Confirm. Add `www` the same way.

Wait a few minutes, then go to Step 4.

## Step 3, Path B · Bring the domain they already have

There are two ways to connect it. Recommend the first.

**B1 · Move the domain's settings to Cloudflare (recommended).** The domain stays registered where it is, renewals included. Only its nameservers change, which lets the root address (`yourname.com`) work, not just `www`.

Before anything changes, check two things:

- **Email on the domain.** Ask: "Do you get email at this domain, like you@yourname.com?" If yes, note who provides it (Google Workspace, Microsoft 365, the domain company, Squarespace email). Cloudflare copies existing settings when the domain is added, but you must confirm the email records (called MX) made it across in Step B1.3. A missing email record means lost email.
- **An existing website.** If the domain currently shows a Squarespace, Wix or other site, that site will stop showing at this address after the move. Make sure that's what they want, and that they've saved anything they need from it.

Then:

1. In Cloudflare, choose **Add a domain** (or **Add a site**), enter the domain, and pick the free plan. Cloudflare scans the domain's current settings.
2. Cloudflare shows two **nameservers**, for example `ada.ns.cloudflare.com` and `bob.ns.cloudflare.com`. Ask them to copy both exactly.
3. In the list of records Cloudflare found, check the email records are there if they use email on the domain. If not, stop and add them before going on (screenshot the old provider's settings first).
4. At the company where the domain lives, replace the nameservers:
   - **GoDaddy:** open the domain from your list of products, find **DNS** or **Nameservers**, choose **Change nameservers**, then the option to use your own (custom) nameservers. Enter Cloudflare's two and save.
   - **Squarespace Domains (including domains moved from Google Domains):** open **Domains**, choose the domain, then **DNS** or **Advanced settings**, then **Nameservers**. Switch to **custom nameservers**, enter Cloudflare's two and save.
   - **Anywhere else:** search their help for "change nameservers". The steps are similar.
   - If the company mentions **DNSSEC**, turn it off before saving. Leaving it on can take the domain offline.
5. Back in Cloudflare, choose **Check nameservers**. The switch can take from a few minutes to a day; Cloudflare emails when the domain is active.
6. Once active, open the Pages project, **Custom domains**, **Set up a custom domain**, and add the root domain, then `www`.

**B2 · Connect only `www` (quicker, more limited).** Keeps everything at the current company. At the domain company, add a CNAME record named `www` that points to `name.pages.dev`, then add `www.yourname.com` under the Pages project's **Custom domains**. Then set up a forward from the root (`yourname.com`) to `https://www.yourname.com` at the domain company, which most of them offer. Use this if they can't or won't change nameservers, for example because someone else manages their email.

**Later, optional:** they can transfer the domain's registration to Cloudflare to renew at cost. It needs an authorization code from the current company and can't happen within 60 days of a purchase or previous transfer. Mention it once; never push it.

## Step 4 · Check it's live

Open `https://yourname.com` together, then `www.yourname.com`. Look for the site, the padlock (HTTPS), and the contact link working. If the browser warns about security, wait 15 minutes: the certificate is still being issued. If it still fails after an hour, ask for a screenshot of the Pages project's **Custom domains** list.

Then send the press notes from `press.md`: the live link, how to update the site, and the one sentence on ownership.

## Updates later

**Without GitHub (default):** make the change as a new proof, export the zip, and in the Pages project choose **Create deployment** (or **Upload**) and drop in the new zip. The address stays the same.

**With GitHub (offer once, after the site is live):** "Want easier updates later? With a free GitHub account, Claude Code can make and publish changes when you ask, with a preview link each time." If yes:

1. They sign up at github.com and verify their email.
2. In Claude Code, connect GitHub, create a repository for the site, and add the site files.
3. In Cloudflare, create a **new** Pages project with **Connect to Git** and choose that repository. A project made by uploading files can't be switched to GitHub later, so this replaces the upload project.
4. Move the custom domain: remove it from the old project, add it to the new one, then delete the old project once the new address works.

After that, every change is a branch with its own preview link, and going to press merges it.

## Never

- Never ask for or accept passwords, codes from their phone, or card details. If they paste one, tell them to change it.
- Never change nameservers for them through another account or tool.
- Never remove a record you don't understand. Ask what it's for first.
