# Decision log

**27 Dec 2026: Track 1, for beauty studios.** I wanted to show that women-led industries are serious insurance customers, and Corgi's new carrier is reported to be targeting salons.

**27 Dec 2026: Property and equipment, not car insurance.** I looked at auto first because so many people need it. In 2025, US commercial auto ran at a combined ratio of about 102.6% (a loss), while commercial property ran at about 79.6% (AM Best figures). Studios also keep buying equipment, which means mid-term changes.

**27 Dec 2026: Corrections are new lines, never edits.** The customer already saw and paid the original charge. Changing it would hide what happened.

**27 Dec 2026: The preview and the saved result share one calculation file.** The broker should never see one price and save another.

**27 Dec 2026: Each payment records which lines it settled.** That lets anyone trace an amount to its action and its payment.

**27 Dec 2026: Pro-rata cancellation, no fee.** It is the easiest rule for a customer to check. A real product would follow state rules.

**27 Dec 2026: Left out claims, renewals and commissions.** The core workflow and the correction scenario came first.

**27 Dec 2026: Redesigned to feel at home next to Corgi.** I moved from plum and cherry to orange, charcoal and white, with clean type and one italic accent, so a Corgi reviewer finds it familiar. The dog is an original drawing. Poise doesn't use Corgi's logo, mascot or artwork.


**27 Dec 2026: Added an Operations page before any extra insurance features.** The role is about removing manual work. Finding who to chase and checking payments against Stripe are jobs people do by hand, so the app now does them.

**27 Dec 2026: Reworked the pages around the questions people ask.** Feedback said the design needed to come from understanding the product. An early tester (me) couldn't tell that $100,000 was the insured value and not the bill. Cover is now drawn as time, because the price is value multiplied by days. The customer sees whether she is covered and why money is due, before anything else. The broker sees what needs doing first.

**28 Dec 2026: Started again from the customer's journey.** Feedback was that the first version looked generated and started in the wrong place, by asking people to pick a role. I looked at how Corgi sells today, designed the screens first, then rebuilt around quote, buy, change and cancel. The look changed too. The spa dog and orange theme went, because they decorated the product instead of explaining it.

**28 Dec 2026: Her policy builds beside the form.** Corgi's sign-up uses half the screen for a picture. I use that half to show what she's buying and what it costs as she answers.

**28 Dec 2026: Admin opens on where sales are lost.** An insurer needs to know which question makes people leave. In the sample data it's "what would it cost to replace?", so that page has quick estimates by studio size.

**28 Dec 2026: Three portals, and one email for one role.** Customers, brokers and admin see the same policy from different sides. Broker agents only see their own clients, and assistants can't see commission.

**28 Dec 2026: Moving a start date keeps the price per day.** The policy gets longer, so I divide by the length it was sold with. Otherwise an earlier start would quietly make every day cheaper.

**28 Dec 2026: Backdating needs a no-loss statement.** Without it, someone could have a fire, then move the start date to before it.

**28 Dec 2026: Moved the screens closer to Corgi's.** My first redesign had its own colours for each portal, so it felt like three products. I followed Corgi's patterns instead: a homepage before sign-up, a sky beside the form, and white cards in the portals. The name, artwork and wording are Poise's own, because I don't have permission to use Corgi's brand.

**28 Dec 2026: Commercial insurance in general, under the Corgi name.** The trial asks for a platform to manage commercial policies, so beauty studios were too narrow. It now sells five covers that most businesses know: property, general liability, commercial auto, workers' compensation and cyber. The Corgi name is for the trial only. Every screen group says it's an unofficial demo, search engines are asked not to list it, and the artwork is still original.

**28 Dec 2026: Brokers can issue without waiting for payment.** The brief says brokers issue policies. Before this, only a customer's payment could start one. Issuing starts cover at once and leaves a bill the customer can see. A past claim still needs an underwriter first.

**28 Dec 2026: Changing an amount closes one cover and opens another.** The old amount is credited and the new one charged for the days left. Every statement line is still an amount, a rate and some days, so a customer can check it.

**28 Dec 2026: Followed Corgi's public journey, step by step.** I captured every page in Corgi's sitemaps and compared the two journeys. Five steps were missing here: a page that explains each cover, a page for brokers, claims help before sign-in, a payment link the broker can send, and a certificate with the holder's name. All five are now in. I used their page order, layout, type and orange, but not their logo, mascot, pictures or wording.

**28 Dec 2026: Gave it its own look, and built on what large insurers share.** I read what ten insurers say their customers can do online: Travelers, The Hartford, Liberty Mutual, Progressive, Chubb, Nationwide, Zurich, CNA, AIG and biBERK. All ten let customers pay and handle claims online. Many offer documents and certificates. Missing here were claim tracking, vehicle cards and comparing limits, so those are in. Automatic payments are common too, but they need saved cards, so they aren't built.

The new look is green for time you're covered and orange for what needs you. A chatbot was the obvious way to answer "am I covered?", but a wrong answer about cover is worse than none, so the answer comes from the policy with fixed rules.

A certificate link is signed, so nobody can edit it to show another policy. It shows no email or street address. Anyone who has the link can open it, and it can't be switched off yet.

**28 Dec 2026: Made the homepage drawing move.** The van parks, everyone walks on, and then each person does their job on a loop. The drawing is cut into parts and moved with CSS, not played as a video, so it stays sharp and can stop at any time. There's a pause button, it stops when it's off screen, and people who ask their device for less motion see it still. To change the drawing, edit `scripts/draw-scene.cjs` and run it.

**28 Dec 2026: Back to orange.** The green look didn't read as Corgi, so it went. Orange now marks time you're covered, buttons and the page you're on. Dark brown marks time added by a correction, stripes mark time not covered, and yellow marks money due. In the portals the menu ran down the right-hand side at first, and is now on the left. On phones there's no room for that, so customers get it along the bottom, and brokers and staff get it along the top.

**28 Dec 2026: A dashboard for the person running the business.** Admin now opens on it. The top half is today: what needs doing, and what we cover. The bottom half is a period you choose, next to the one before it. Every number comes from the policies, statement, quotes and claims already in the database, so it can't drift from the other pages. "Claims against premium" uses the customer's own estimate, leaves out declined claims, and only counts premium for days already covered. When a start date is corrected, the chart's past changes too, because it follows the dates cover ran.

**28 Dec 2026: The homepage gives a price before it asks for anything.** "Am I covered if…" is gone. It made people think about disasters before they'd seen the product, and none of the sites I compared had one. The instant quote took its place: pick a business and see a real price. It uses typical amounts, and says so, because an instant price that changes later without warning would lose trust.

**28 Dec 2026: Fewer words.** The point is that this is quick, so the pages had to be quick to read. I kept the sentences people act on: what isn't covered, when an underwriter gets involved, and that this isn't real insurance. The layout borrows ideas from Panta, Vouch, Mobbin and Cloud Insurance, in Corgi's orange. The drawing's pause button went too. It still stops off screen, and for people who ask their device for less motion.

**28 Dec 2026: Rebuilt the public pages in Corgi's order, under our own name.** I went through Corgi's homepage one section at a time and used the same order, spacing and kinds of block: a centred headline over a painted scene, a shortcut bar, tabs, big and small cards, a light and a blue card on black, and claims shown as three screens. Two things are different on purpose. Tapping a business shows a real price instead of a picture, and the name is Poise again. A site this close to theirs, using their name and taking payments, could be mistaken for the real one. The drawings and words are ours.

**28 Dec 2026: Took out what made it look generated.** I worked through the checklist in the open unslop skill by Damir Sokolovsky (CC BY 4.0, github.com/heydamir/unslop). Gone: choppy three-word slogans, icon boxes, pill buttons, heavy squeezed headings, filler numbers and all-orange charts. Spacing now sits on a 4px grid. I kept the centred homepage, which the checklist advises against, because Corgi's is centred.

**28 Dec 2026: Made our own studio pictures and dropped the drawing.** The moving drawing looked like a storybook, not a business. I tried stock photos, but they'd be the same ones other sites use. So I built the sets in 3D and lit them like product photography: a shop, an office, a workshop and a van for the homepage, and one object for each cover. They're renders, not photographs. They're ours, they're in our colours, and `scripts/studio.py` can make more.

**28 Dec 2026: Orange, cream and sand only.** The blue sky, the blue card and the black sections are gone. A sunlit wall sits behind the price and the quote form. Black is now only for text. The headline is "Instant insurance for every business", because naming three trades told everyone else to leave.

**28 Dec 2026: Real photos instead of the 3D set.** The 3D pictures were tidy but looked artificial, and everything was orange. The photos are now of real people at work, chosen for colour, from Pexels (free licence, IDs in `components/photo.tsx`). The interface stays orange, cream and sand, so the photos bring the colour. The people in them aren't customers and nothing says they are.

**28 Dec 2026: The homepage is the product, not a brochure.** Pick a business and the headline, photo and price change. Drag the payroll and the price follows. Drag a start date and see the $28 difference, with the first bill kept. These use the same pricing code as the real quote and the real correction, so a visitor can't see one number here and another at checkout. Nothing plays by itself, everything works by keyboard and touch, and people who ask for less motion get none.

**28 Dec 2026: One place to see who changed what.** Policies and quotes already kept their own history, so Activity reads those instead of keeping a second copy that could disagree. State rules, licenses, AI keys and stopped sales had no history, so they now have one. The database refuses edits to all of it.

**28 Dec 2026: The sale stops where it isn't allowed.** US insurance is approved state by state, and each broker needs their own license. The check runs on the server when a customer picks a state or a cover, and again when a quote is sent, bought or issued, or cover is added. Admin can change the rules, and each stopped sale is recorded. The rules are samples.

**28 Dec 2026: A customer's AI can read and draft, never act.** An assistant can misread a policy or be tricked by something it reads, so a person always sends the claim. The key works for one customer and is shown once.

**28 Dec 2026: "Tell us what you do" instead of a chat box.** A chat on the homepage would compete with the instant quote. One text box does the useful part: type "I'm a plumber" and see a typical price. It matches words, not meaning, and asks people to pick when it isn't sure. The price is a real one for typical amounts, not a low one to draw people in.

**28 Dec 2026: The Corgi name again, with clearer labels.** This is a trial for Corgi, so it carries Corgi's name and orange. The risk I noted before still stands: it could be mistaken for the real site. So "unofficial trial demo" now sits beside the name, the banner stays on every public page, search engines are asked not to list it, and it doesn't use Corgi's logo, mascot or pictures.

**28 Dec 2026: Real photos and things to try on every public page.** Brokers, Insurance and Claims were still grids of white boxes, which looked generated next to the homepage. Each now opens on a real photo, or a clip that freezes, and explains itself through something you can move: a price, a commission, one client's year, a checklist. The numbers follow the same rates as the product.

**28 Dec 2026: Staff need a password. Visitors can look.** Admin used to open with one click, so anyone with the link could send refunds or delete the data. Each staff member now has an account and a role, and the history names the person instead of "Admin". Reviewers still need to see the admin side, so a visitor can open every page but the server refuses any change. The owner's password lives in the hosting settings. If it isn't set, nobody can log in as staff.

**28 Dec 2026: No sale without a yes to the terms.** The tick is checked on the server and kept in the quote's history with the version of the wording. When a broker issues, they confirm their client agreed. The wording is a sample and says so on every page.

**28 Dec 2026: Count pages, not people.** To see where visitors give up, the site adds one to a daily count each time a page opens. It keeps no cookie, address or device, so there's nothing to ask permission for.

**28 Dec 2026: Corgi's real logo, with the label kept.** Corgi allowed its logo for this trial. The certificate and vehicle cards don't carry it, because a printed page with a real insurer's logo could be mistaken for real proof of cover.

**28 Dec 2026: One picture explains the money.** People struggle with a second charge, a fixed date and a refund. All three are a price for each day times some days, so all three are a piece of the same drawing. It comes from the same numbers as the bill, and a test fails if the two ever differ.

**28 Dec 2026: Price first, name last.** The quote used to ask for an email before showing anything. Now it's four questions, then the price, then who it's for. Answers stay in the browser tab until that last step. The server still checks every answer, using the same rules as before.

**28 Dec 2026: Four menu items for customers.** Cover, Money, Claims and Help. Documents, changes, renewal, quotes and AI access are used less, so they're listed on the Cover page.

**28 Dec 2026: Prices are numbered lists, not numbers in the code.** Changing a price used to need a developer. Now a change is written, tested on typical businesses, approved by the owner, and goes live on its day. An approved list can't be edited, so we can always say what a price was and who agreed to it. I allow one change at a time, so nobody approves a price tested against an old list.

**28 Dec 2026: A price we gave is a price we keep.** A quote saves its rates when it's finished, because we promise to hold it for 30 days. A policy saves the rate for each cover. A new list only reaches new quotes and newly added cover. If the price moves while someone is on the page, we stop and show the new one instead of charging a number they didn't see.

**28 Dec 2026: One person can write and approve a price.** Two people would be safer, but a small team may only have an owner. So it's allowed, and the history says it was the same person.

**28 Dec 2026: The drawing leads, and the pages are built around it.** Feedback scored the look 3.5 out of 10 and called it generic. The one thing here nobody else has is the drawn year, and it was squeezed into a small card. Now it runs across the homepage photo, stays in view while you read one business's year, and builds up as you switch covers on. Each cover has its own shade, the same on every page. I went through every screen nine times on a phone and a computer, wrote down the worst faults, and fixed those first.

**28 Dec 2026: Insurance is a policy you build, not a page you read.** It was five photos with text beside them. Now you switch covers on, drag the amounts and see the total. What you chose carries on into the quote.

**28 Dec 2026: Three example years, not one.** With only a flower shop, the homepage could look like insurance for florists. The same space now switches between a flower shop, a restaurant and a builder. Each adds a different cover and makes a different claim, and all three are labelled as examples. The sums use the live prices.

**28 Dec 2026: "Could buy today" means exactly that.** The broker headline counted clients who had stopped halfway or were waiting for our underwriter. It now counts only quotes that would go through if the client paid now, and the pipeline uses the same rule.

**28 Dec 2026: Limits and cancelling can be read, not edited.** Staff can now see both on Products. Changing how cancelling works would change refunds on policies people have already bought, so it needs versions and approval, as prices have. I left that out rather than rush it.

**28 Dec 2026: Resetting clears the message log.** The log kept emails about customers who no longer existed. Staff history still can't be deleted.

**28 Dec 2026: The whole shot, with the year beside it.** The drawing sat on top of the homepage film and hid its lower half, and the wide frame cropped the rest. The film now has its own full frame and the year sits next to it. Replay appears only when you point at the film, tap it or reach it with the keyboard.

**28 Dec 2026: The example years are small businesses.** Lower totals are more encouraging, but only if they're true. So the examples insure less, at the same rates as everyone else. Each says what it insures, and the page says bigger businesses pay more.

**29 Dec 2026: Brokers quote the same way customers do.** A broker's new quote used the older pages, one step at a time, and saved a client before there was a price. It's now the same four questions customers get, worded about the client and kept inside the broker's portal. Owners and agents see their commission as the price changes. Assistants don't, as before. Moving on to another page clears the answers, so one client's details can't end up in the next client's quote.

**29 Dec 2026: Rebuilt after a review from Corgi.** The feedback was that the site read as childlike, showed prices nobody had asked for, and explained the same thing several times. This replaces several decisions above:
- **No price before a quote.** The example years, the policy builder with a running total and the drawn year are gone. A price appears only at the end of a quote.
- **Brokers start with the client.** They add a name, contact and address, or open an existing client. Before, the client came last, so it wasn't clear who the quote was for.
- **Insurance terms.** Effective date, limit, deductible, endorsement, prorated and unearned premium replace the everyday wording. Auto ID cards say what they're for.
- **Each fact once.** The customer's page is status, term, premium and balance, a coverage table, then what they can do. Payments are only in Billing.
- **One word on every button.** Longer actions are links with a short description.
- **Orange and white.** The brighter Corgi orange, with bold white text large enough to pass the contrast rules. Small text never sits on orange.
- **Help follows the login.** Customers see customer help, brokers see broker help.
- **No stock photos or film.** The pictures are now drawn insurance paperwork: certificates, schedules, ID cards and claim forms in folders. They show what the product handles, and they are ours (`components/art.tsx`).
- **No decorative graphs.** The drawing of the year on each statement line is gone. The calculation is shown as a short table of figures.
- **The forms sit inside the portal.** Changing, adding and cancelling keep the menu on the left, with the premium effect beside the form.
- **Commission has its own page.** The broker portal opens on clients.

**29 Dec 2026: Certificates are issued and kept, not only printed.** A certificate goes to a named holder, and the business needs to know who has one. Each is recorded on the policy with its date and issuer. Its link shows current coverage, so a canceled policy can't be passed off as active.

**29 Dec 2026: Cancelling isn't the end.** The review asked what happens after a policy is canceled. The form now says so before you confirm: when coverage ends, what is refunded, what issued certificates will show, and that reinstatement isn't available. Before this, a canceled customer couldn't get a new quote because their email was already in use. Now they and their broker can start one from the last answers. The effective date and the prior claims question are asked again. The earlier policy's statement stays open to them, and a loss from that term can still be reported.

**29 Dec 2026: One set of rules for every page.** The review was applied page by page, so pages had drifted apart. These now hold everywhere:
- One size each for page titles, section titles, fields, cards and buttons. Login and error pages keep a smaller title.
- Certificates, ID cards and a broker's new quote sit inside the portal like every other page, with the way back at the top.
- Limits and annual premium are in whole dollars unless there are cents. Anything billed, paid or refunded always shows cents.
- Annual premium means the full-year price of current coverage. Staff and brokers used to see the billed amount under that name, so a customer's $2,900 read as $2,744. A test now compares the two.
- A direct customer's records never name a broker. The sample policies did, and a test now checks it.

**29 Dec 2026: Less white.** Nearly every page was white boxes on a near-white page. White is now only for cards and fields. Pages sit on sand, the top of each public page and the key figures are peach, and the homepage has one solid orange band. There are no black blocks, because the review said orange and black don't work together.

**29 Dec 2026: Standard controls.** Rereading the review showed two points applied only in part and one missed.
- Rows of small filter pills are now dropdowns, on Clients, Customers, Activity and Dashboard. Help has a link instead.
- The one-word rule covers every button, including small ones such as Calculation, Duplicate and Logout. Business types and account names are choices, so they keep their full names.
- The grid of date buttons, the sliders and the preset limit boxes are gone. Dates use a date field, amounts a text field and limits a dropdown. The test for the preset boxes went with them.

**29 Dec 2026: The quote assumes nothing.** The review said the site read as if it already knew the customer.
- Coverage, values, payroll, limits and state all start blank. The customer or broker enters each one, and only then is there a premium.
- Adding or changing coverage shows a dash, not $0.00, until there is something to price.
- Liability and cyber limits are the same fixed choices in a quote and on a policy change, checked on the server.
- Policy history lists changes to the policy. Payments and refunds are only in the statement.

**29 Dec 2026: No black text.** The review said orange and black don't go well together, and black text still stood out once the pages turned sand and peach. All text, icons and drawings now use a warm brown, with a softer brown for secondary text. Both browns measure at least 5 to 1 on every page background.

**29 Dec 2026: Text colors from corgi.com.** This replaces the brown above. Side by side, the brown looked rusty and headings lost weight. Text now uses the colors measured on corgi.com: #191919 for headings, #272625 for text and controls, and #63615f for secondary text. Corgi also uses a lighter grey, #716f6d, which is left out because it is hard to read on peach.

**29 Dec 2026: Our own pictures of real objects.** The drawn paperwork looked flat next to Corgi's folders, stamps and magnifying glass. Those pictures belong to Corgi, and stock photos were ruled out in review, so I modeled our own in 3D with Blender: folders, boxes, a wet floor sign, a van, a hard hat, a padlock, a stamp and a claim photo under a magnifying glass. Each one stands for the coverage or task beside it. They are renders, not photographs, and show no real customer or loss.

**29 Dec 2026: Some film and small movements are back.** About a quarter of the earlier footage returns as one Industries row: a florist clip that plays once and holds its last frame, and two short loops of a kitchen and a builder. They are Pexels clips, which the review advised against. I picked the ones that show work instead of posing, and they are served from this site. Six of the 3D pictures also have one slow movement each. Everything moves only while it is on screen, one Pause button in the footer stops it all, and nothing moves for people who ask their device for less motion.

**29 Dec 2026: A redesign for daily use.** I went through every screen looking for what made it read as a generated prototype. This replaces the peach panels and orange band from "Less white".
- Nearly every section sat in its own rounded card. Sections are now divided by a line. A border is only used around things you compare or act on, such as quotes, the premium summary and certificates.
- Lists that were really tables are now tables: Activity, Reconciliation, Reviews, policy history and the statement, which shows a running balance.
- Headings, buttons and fields are smaller, so a working screen holds about twice as much. On a phone, fields and buttons keep a 44px touch height.
- A status is a dot and a word. Only a problem colors the word. Orange marks the one main action on a page, and buttons repeated down a list are plain.
- The eleven Admin pages are grouped as Operations, Configuration and Administration.
- A thin bar shows while a page loads. I didn't use Next.js loading screens because they make redirects and missing pages answer as if they had loaded.
- The main button keeps Corgi's #ff5c00. White on it only passes the contrast rules when it is large and bold, so the word on a main button is larger than the text around it.
- Two layered stylesheets are now one, ordered by purpose, with one scale for spacing, type and corners.

**29 Dec 2026: Brokers can invite a client.** A broker could finish a quote and email it, but couldn't hand the questions to the client, and the email had no link. Clients now has Invite. The link is signed, names one quote and stops working once that quote is bought or closed. Every quote email and reminder carries the same link. The client page shows it too, because demo emails only reach a test inbox.

**29 Dec 2026: The homepage opens with a rocket.** A rocket leaves Earth, comes towards the visitor and stops, and the word painted on its side completes the headline: Commercial, insurance, for your business.
- It plays once, in 4.4 seconds, and holds its last frame. The buttons work the whole time.
- The headline is ordinary text, so search engines and screen readers get the full sentence. People who ask for less motion, or whose browser blocks video, get the finished picture straight away.
- The rocket, stars and flame are our own 3D work. The Earth is NASA's Blue Marble, which is free to use. The review said orange and black don't go together, so the sky is deep blue.
- Phones have their own upright version, so the word stays readable.
- The folders moved down the page to introduce the single policy.

**29 Dec 2026: A second pass against the review, line by line.** I reread every point in the review and compared it with each screen. I also asked what each section is for and removed anything with no answer.
- The three Industries clips stay. The review advised against stock footage, but they show real people at work, which the 3D pictures can't. Each one now starts a quote with that business type chosen.
- Things said twice are now said once: the coverage list on the homepage, the trial label in the header, the coverages beside the quote form and the refund amount when canceling.
- Eligibility asks first, then answers.
- Staff can search customers. The orange Reviews button is gone, because the menu already has it.
- The sample data includes two claims, so Claims and the loss ratio have something to show. They appear after the sample data is reset.

**29 Dec 2026: The homepage is one climb.** The short version read as too basic, with nothing that stood out. It is long again, and every section has its own layout and something to do, on one theme: a rocket going up.
- As the page scrolls, a rocket rises from the cloud tops to orbit, and each height is a stage of a business with the coverage it adds. The section pins only when motion is allowed. Otherwise its tabs switch between stills.
- The sky, the clouds and the curve of the Earth are calculated (light scattering in air, and cloud volume), not photographed. City lights follow NASA's night map. The objects are our own 3D models, lit to match.
- The sliding names are the fictional businesses in the sample data, and the page says so. Using real customers' names would claim an endorsement this demo doesn't have. Later replaced by sample reviews, below.
- The large quotation is a line from our own policy terms, not a made-up testimonial.
- The sheets of paper show how a premium is worked out rather than a price, because nothing has been quoted yet.
- A stage can start a quote with several coverages selected, so `/get-started?need=` accepts a list.

**29 Dec 2026: The opening is a framed picture, not a full screen.** The rocket film took up the whole first screen. It is now about half that size, and the headline is printed over it in orange, running past the edges of the frame. The headline shows from the start instead of waiting for the rocket. Phones use the same film, so the separate tall one is gone.

**29 Dec 2026: The sliding strip shows sample reviews.** It replaces the sliding business names, which copied corgi.com too closely. The reviews are written for the demo, and the strip is headed "Sample reviews" so nobody takes them for real customers. Each speaker is a policyholder in the sample data. The portraits are drawn, not photos of real people. It sits between the policy file and "Coverage for every stage", so the opening leads straight into what the product does.

**29 Dec 2026: The rocket writes the headline.** The orange headline printed over the frame is gone. The rocket now glides along each line and its flame writes "Commercial." and "for your business" in handwriting. Each letter is fire at first and sets white, like the stars. It first flew the shape of every letter, which was too much movement to read. The rocket then loops, stops in the middle with "insurance" on its side, and freezes there.
- The headline is still text in the page for screen readers and search. Paused, on a device that asks for less motion, or without scripts, the finished picture shows straight away.
- Phones have their own square film, because the words would be too small in the wide one.
- The handwriting is EMS Felix, a free single-line font, so the flame can follow every letter. It rises at the same angle as the rocket.
- The review bubbles are white with dark writing and orange names. Peach bubbles on a cream page were too much of the same color.

**29 Dec 2026: The homepage rocket flies through the application.** It crosses the sky at the top of the quote, one hop for each step, and leaves the picture once the policy is paid for. It drifts up and down as it flies, and its steam sets white like the headline, then fades.
- It only shows on the customer's own application. A broker quotes all day, so they keep the plain screen.
- The step number and the list of answers stay. The rocket adds to them, so nobody has to read a picture to know where they are.
- It has a Pause button, and stays still on a device that asks for less motion.
- The application screens have larger type, larger fields, one main button and a short slide between steps.

**29 Dec 2026: More in the customer menu, and a new homepage order.**
- The customer menu went from four pages to ten, in three groups: the policy, the account and support. A phone keeps five along the bottom and lists the rest under Policy.
- Contact and the certificate keep the customer inside their account, with the right menu item marked.
- After a payment, the policy page lists what to do next: certificate, auto ID cards, statement.
- The homepage now goes: what is covered, who it is for, what you receive, reviews, choosing coverage, pricing, how it works, claims, brokers, quote.
- Pricing has its own section. It shows what each premium is worked out from and still no amounts, because a price only appears at the end of a quote. It replaces the formula quotation and the slider under Our advantage.
- The altitude readout is gone, and refunds and claim steps are each explained once.

**29 Dec 2026: Renewing online, claim photos, and what to do first.**
- A renewal is a policy of its own that starts the day the old term ends. The old statement closes as it stands, and every charge, refund and correction keeps working by the same rules.
- Renewal opens 60 days before the end. It uses the rates of that day, and each amount can be updated before paying. It counts only once payment clears, or once a broker or staff member renews it and the client is billed.
- Canceling the current term cancels a paid renewal too and credits it in full. Changes to the current term don't carry over, and the renewal page says so.
- A prior claim doesn't send a renewal to underwriting. A real insurer would look at it.
- A claim can have up to 4 photos. They are made smaller in the browser, which also removes the location saved in a phone photo. The server checks what each file really is. The customer, their broker and staff can open them, and a visitor can't.
- The broker's list and the staff dashboard now start with what needs doing. Each item opens the matching list or policy.
- The loss ratio says how much of it is still undecided.

**29 Dec 2026: The portals were rebuilt around time.** The homepage played like a film and the pages behind the login looked like a spreadsheet.
- A policy is money used up day by day, so the customer's page opens on the policy year. The rocket sits on today. Dragging it to any day shows the premium used and the refund on that day, with the same sums as the cancel page. The cancel page uses it to pick the date.
- One big moment, and only where it says something. A first version also put the sky on the broker's list, the staff chart, the documents and the claims page, and the rocket on the login. That made it a theme instead of an idea, so those are plain now.
- Search opens from every portal page with Ctrl K. It finds pages, clients, policies and changes by everyday words. A customer can type "refund on Mar 3" and read the amount. It is plain matching, not AI, so it never guesses a number.
- `/api/find` returns only what the person asking can already open.
- Billing opens with the whole statement as one sum. Documents are shown as plain sheets with the customer's details on them. A claim starts by picking a picture of what was affected, and nothing is picked in advance.
- The horizon picture is taken from the last frame of the homepage film.

**29 Dec 2026: A new opening, in the same film as the rest.** The handwritten headline looked drawn next to the calculated sky further down the page, as if two different people had made them.
- The opening now uses the same 3D rocket, smoke, clouds and calculated air as "Coverage for every stage", in full daylight. Lower down the page it is dawn, then orbit, so the page is one flight.
- The headline is set in the site's own typeface. It lights in Corgi orange as the rocket goes by and cools to white. Solid 3D letters were tried and looked like WordArt.
- The rocket no longer loops. It flies in once, turns to show "insurance", and holds.
- It is mounted in a white border, and the pages behind it went from cream to near white.
- The sky above the application is the same daylight.
