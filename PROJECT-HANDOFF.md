# 16 November 2026 — navigation: one bar, "Your bake" (Claude)

- A neutral review found three lists behind three buttons (Menu, the step link, Sections), a "My bake" label that did nothing, and Menu repeating My choices and Pizzas. Romaric compared four interactive mock-ups and chose one switcher with a journey layout.
- The bar is one button and opens "Your bake": sections on one line with what each is for, "You are here", ticks behind, the recipe-dependent parts disabled until the recipe exists. My bake's answers sit under it while it is current; Custom groups them The basics / Customize. Menu lost My choices and Pizzas.
- Next: independent first-time-baker reviews on the live site after deploy.

# 16 November 2026 — design pass: one look across the journeys (Claude)

- Three read-only agents screenshotted every page on the live site and proposed only clear visual improvements, each with a before/after; Romaric approved all 37. Shipped as #112 (setup, G1 and S1–S10), #114 (Pizzas, Shopping, Fillings, P1–P10 and F1–F6) and #113 (Recipe, Preparation, Baking, R1–R10).
- Shared rules that came out of it: one sheet header (`SHEET_TITLE` / `SHEET_CLOSE` in `app/lib/navButtons.ts`: 17 px title, 44 px cream ✕ on the 16 px gutter), and Fillings sheets slide up like the pizza sheets. Fold-outs use `summary.bh-chevron` (▾ after, terra), not the browser marker or `.bh-disclosure`. Active filters are terra on `rgba(107,68,35,.07)`, never red on pink. Inline help links (`how to weigh it ▾`) keep a 44 px tap area through padding plus negative margin, so they add no line height.
- R4 was a real bug: the preferment stage's "how to weigh it ▾" was plain text. It is now the same toggle as the direct-dough row, and the separate "Small yeast dose" fold-out is gone.
- First-visit flash (Romaric's recording): the style page drew empty frames that filled in one by one. `StylePhotoPreload` on the home page loads the pizza style photos and the first bread group at low priority with the same `next/image` props.
- Left as they are, on purpose: the purple wine-pairing box, two 28 px titles on a Preparation step, the French "Commencer la préparation →" wrap (it belongs to the shared bar), and the inline time editor's Close row (needs restructuring).

# 14 November 2026 (evening) — the bake-time fork reads as a choice (Claude)

- Romaric: with Generate in the bar and Customize as a lone card, the step no longer read as two paths. The bake-time step now ends on two stacked buttons: "Generate my recipe →" filled, "Customize my bake" outlined with three words of what it opens ("flour, preferment, hydration"; FR "farine, préferment, hydratation"; starter for levain styles, no preferment where only direct dough applies). Simple shows no equipment or hydration detail. The bar holds only "‹ Previous" on this step, the one fork in setup.
- The busy-time chip "+ Custom" is "+ Add a time" (FR "+ Ajouter un créneau"), so "Custom" is not on the screen twice.

# 14 November 2026 (evening) — starter asked, bread flour basis on Quantity, oven rounds (Claude)

- The starter's place ("Where has it been since last fed?") and activity ("How active is it?") start unanswered on the Custom Starter step and the step waits for them; an answer is kept through reloads as a confirmed setting (`starterLocationAnswered`, `starterMatureAnswered`; `confirmSetting('starterLocation'|'starterMature')`). Simple's "Where is your starter now?" counts as the place.
- Bread quantity by flour weight moved from Fine-tune to Quantity, behind Adjust, in Simple and Custom ("Set by flour weight instead" / "Set by piece weight instead"). Romaric: a baker who weighs by flour looks for it beside the quantity.
- Lean breads larger than one oven load (`piecesPerOvenLoad`) bake in rounds spaced by the longest bake plus 10 min on the 15-minute grid (`ovenRounds`). Your plan lists "Bake round 2…" and "Last round out"; the guide's bake step names each round's time. The bake time stays the first round's.

# 14 November 2026 (evening) — polish audit, wording and smaller screens (Claude)

- Busy times speak plainly: "Add a busy time / Name (optional) / From / To / Add" (FR "Ajouter un moment occupé"), "Change my busy times", and a step left in one reads "Someone else takes the dough out" (confirm: "Yes, someone will"). The decision sheet's close says where it goes: "Back to the bake time".
- French: Pâtons au réfrigérateur, Préchauffer le four, "Répétez sur les 4 côtés.", "Votre plan".
- Inline time editor: no repeated step name or tick above the field; after Update the page stays on the edited row and its note.
- Fine-tune: number fields 96 px beside their labels; "Why this value?" is one line ("Style 62% · oven +3 · flour +2 → 67%"); the measured temperature field is named Poolish, Biga or Starter.
- Starter card: no second "Your starter" label, questions in sentence case, the hydration line is an assumption without "not supported". (Not changed: activity and location stay preselected; changing them needs a stored "answered" flag, see notes.)
- Pizzas filters: sheet titles are the chip names, a 44 px ✕, Dietary no longer repeated in More, Reset only once something is set, setup's style names. Busy times and the guide's tips use the app's chevron (`summary.bh-chevron`). Selected sandwich cards are cream and brown. Create my pizza: plain group headings, "Saved for your next bakes".
- Menu: "My choices", "Pizzas", no "Save recipe" once there is a recipe (Save is in the header), no "Done" in Language & units.
- Why? notes for the rise are whole sentences ("the dough is ready when it has grown by half to three quarters"); "Rising tips".
- Large lean-bread bakes say "Bake in 5 rounds of up to 4" at the head of the bake (`piecesPerOvenLoad`: 4 baguettes or fougasses, 2 loaves, 1 per Dutch oven, more in a wood oven). The timeline is not yet shifted per round.
- With-my-base entry: its title uses the page-title style.

# 14 November 2026 (afternoon) — polish audit, one bottom bar and page tops (Claude)

- Back controls show their destination short ("‹ Recipe", "‹ Shopping list", FR "‹ Recette"), so the bar never wraps; the full phrase ("Back to Recipe", "Retour à la recette") stays as the accessible name (`BackLabel`, `withBackLabel` in BottomActions). French back labels carry their article ("Retour à la recette", "aux courses", "à la préparation", "aux garnitures"). "Update and back to Recipe" is "Update recipe".
- Generate my recipe is the bake-time step's forward button in the bar; Customize my bake stays a card above it.
- My choices with a current recipe: "‹ Recipe" on the left, the next section (Pizzas →, else Shopping list →) on the right. Rows follow the order asked (style, quantity, kitchen, bake time, busy times, then Custom's), the bake time reads on one line, Busy times has its own row, and Fine-tune reads "Dough · 62% water · 2.8% salt".
- The Pizzas and sandwich bars go back and forward only; the tally under the title (sandwiches: "See my selection" in the portion line) opens the selection.
- Preparation and Baking & serving open on their own H1 and one line of times; the timing summary keeps only what acts on them (adjust, calendar); no "Overview" label, no step numbers in the overview list. The bake name and summary head the Recipe only.
- Shopping list: title at the page edge, one line ("Toppings for your 2 chosen pizzas · 2 still to choose", the second part a soft link to Pizzas, at Romaric's request), ingredient names setting at the foot, one Share button with the two ways under it, garlic in cloves.
- Guide step navigation has the bar's shape; the guide's start button is the primary style and says "Bake the bread" for oven breads. Bread wording: "Baking guide", "Baking & serving →" from fillings, "tartines" not "toasts"; Baking & serving offers the fillings link from the assembly view only.

# 14 November 2026 (afternoon) — polish audit, one fact once (Claude)

- Yeast reads to what a kitchen scale shows: one decimal from 0.1 g, one significant figure below (`formatPrefermentDose`, `formatYeastDose`): "0.5 g", not "0.524 g". The exact dose stays in the dilution arithmetic and the baker's % in Custom. Imperial keeps grams under 10 g (`displayWeight`).
- The "Plan updated" card names yeast only when its share of the flour changed (a new timing), never the flour: the ingredients below already show new amounts.
- The flour blend names each share once (the rows under the bar); the bar has no labels, the "Flour 1/2" headings no %.
- Sandwiches and other meals: one portion line, on the choosing page only ("5 sandwiches · your 4 baguettes make about 11"). The Shopping list has two plain groups, "For the dough" (no water) and "For the fillings"; the bread preamble and "Whole batch…" line are gone.
- Kitchen: the zone is named once, under the slider; the hot end is gold, not coral (coral is for hydration).
- Quantity › Adjust: the weight is read on the "Each pizza" line, not repeated in the panel.
- Hidden when they do not help: the greyed starter card on the Yeast step, the batch card unless the dough needs splitting, and the fermentation container question (nothing used its answer; `containerCapacityLitres` stays in saved sessions, unused).

# 14 November 2026 (afternoon) — polish audit, fixes (Claude)

Three phone walk-throughs of the live site (pizza Simple; Custom with poolish, biga and levain; bread, meals and returning visits) produced a proposal page; Romaric approved all of it. This first part is the fixes.
- A poolish or biga that cannot be ready before the bake (chosen after the bake time, or from My choices) is said so on the Preferment step, with what fits: the poolish (for a biga), direct dough, or the nearest bake that keeps it (`prefermentTooClose`). The step waits for one of them; a plan never starts in the past. Changing the preferment clears a flour share set for the other one.
- Planned times read on the 15-minute grid everywhere (`formatPlanTime`, `formatPlanClock`, `formatPlanDuration`; the engine keeps exact minutes): the Recipe's Your plan, the curve, Preparation and the guide used to say 7:45, 7:44 and 6:02pm for the same plan. Durations under an hour read to 5 minutes. Countdowns keep `formatDuration`.
- The Recipe's "Fermentation curve ▾" shows the chart and its caption only (`chartOnly`); the closing claim that every step avoids busy times is gone, and a Your plan step kept inside a busy time says "during a busy time".
- "How to weigh it ▾" opens full width under the yeast row (`wideSub` on IngRow) as one neutral note; its chevron flips.
- Smaller: no "→ →" in the sandwich selection sheet; no "Edit my selection" beside ✕ in either selection sheet; flatbreads are counted as pitas, piadinas, bagels… (`breadNoun`), pan-cooked ones are "cooked", not put in the oven; the batch line reads "Your 4 baguettes make 1.28 kg of dough"; the water line names the liquid water and the ice ("972 g room-temperature water + 179 g ice"); suggested bake times that even the most yeast cannot meet are skipped; the Weekdays chip is hidden when the plan has no weekday; the More filters course toggle and the Create-my-pizza free-text row stay inside the sheet; the pizza summary's ✕ is a 44px circle; clearing a flour search returns to the style's common choices.

# 14 November 2026 — Custom asks instead of assuming; Fridge & water in Fine-tune (Claude)

- Custom showed Simple's silent home oven, hand kneading and instant yeast as chosen, under "Your usual equipment" (shown whenever any profile value was prefilled). Now the oven, mixer and yeast start unselected in Custom and the step waits for a choice (`ovenPicked`, `mixerPicked`, `yeastPicked`: confirmed values only). A selection that really comes from the baker profile is preselected with "From your profile — check it for this bake." (`equipmentFromProfile`). Simple is unchanged.
- The batch card ("1 batch · Adjust") is hidden while one batch fits with room to spare (`batchComfortable`: one batch, no count or capacity set, dough ≤ 80% of the estimated capacity). When it shows, the mixer capacity field is inside Adjust (`capacityField` on MixingBatchControl); the separate "My mixer capacity" disclosure is gone.
- The Fridge & water step is removed from Custom; its content is a "Fridge & water" group at the end of Fine-tune: the fridge temperature as a number field, the water source, and the ice method only with a spiral mixer. Leaving the equipment step now settles `customKitchenConfirmed`.
- Fine-tune saves a field only when its value changes (a tap through a field used to count as an edit), and "Reset recommended values" shows only when a value differs from its recommendation.

# 14 November 2026 — the Pizzas page (Claude)

Romaric: the top of the toppings page was busy for a first visit, and the section is about choosing pizzas.
- The pizza section is named "Pizzas" everywhere (Sections, "Pizzas →" on the Recipe, "Back to Pizzas" / "Retour aux pizzas" on the Shopping list). Bread keeps "Fillings" or its family's word.
- The page opens on "Which pizzas?" and one line: "Pick one for each of your 4 dough balls." Once pizzas are chosen it reads "N of M chosen · See my selection", which opens the existing selection sheet (scales to any number of pizzas; the bottom bar stays Back · Next).
- No bake summary block on this page; the "Pizzas suited to: … · Change" bar is the first filter chip ("Neapolitan ▾", `data-style-chip`); the pool size is in the search placeholder ("Search 111 pizzas or an ingredient…"); the results count with "Clear filters" shows only while filtering (`data-results-count`); "+ Create my own pizza" sits above the first pizza until the baker has creations (`data-create-pizza`).
- `tests/mobile/pizzas-page.spec.cjs` (CI) walks it in EN and FR.

# 13 November 2026 (evening) — no font swap on first load; Recipe bar like the others (Claude)

- The "micro flash" a second after the first load was the font: next/font announced Figtree only in the streamed page data, so the browser fetched it after the first paint and swapped Arial-shaped text for Figtree (~1.4 s, with a layout shift on the opening cards). Figtree now lives at `public/fonts/figtree-latin.woff2`, is declared in globals.css (`font-display: optional`, with the same metric-matched Arial fallback next/font generated) and preloaded in the layout `<head>`. Measured locally: font ready at 0.30 s, first paint 0.38 s, no shift. DM Mono (yeast panel only) is no longer preloaded on every page.
- The Recipe's bottom bar uses the section layout: My choices on the left (its way back), Toppings / Shopping list on the right.

# 13 November 2026 — no undo banner after "New bake" (Claude)

Romaric: "Previous bake kept on this device · Undo new bake" brought little. It is removed (with its 8-second timer, which broke the no-timed-messages rule). A bake with a recipe stays in Menu → My bakes with Resume; an unfinished setup is simply redone. The previous session is still written to `bh_previous_bake_v1` (session.ts); nothing in the page offers it any more.

# 13 November 2026 (afternoon) — Fine-tune, one-line title, end of Custom (Claude)

- Fine-tune: "Help with adjustments" is gone. Hydration carries "Classic for this style: 60–65%." (plus the calculated value when it leaves that range), the allowance "Covers dough left in the bowl; 1.5% is typical.", oil and sugar a note only above 0. "Reset recommended values" appears only when a value was changed.
- The Recipe title is the name alone ("Pizza night"); the day leads the summary line ("Sun 15 Nov · 4 pizzas · Classic Neapolitan · 260 g each"). The calendar and saved bakes keep the name with the day (`bakeAutoTitle`); on screen `bakeAutoName`.
- Custom reached from the bake-time question ends on Fine-tune with "Create my recipe" (`fineTuneFinishes`), never walking back to the bake time. A clash still opens the "Before your recipe" sheet once: the step mounts its planner showing only that sheet (`.bh-plan-sheet-only`).
- "More timing options" is gone. Custom's Your plan has "Fermentation curve ▾", the planner's "About this plan" curve shown read-only in place (`planChart`, `.bh-plan-chart`); one planner instance at a time (`planChartOpen` unmounts the setup step's). Sourdough keeps "Change times".

# 13 November 2026 — the Recipe's top, and times moved from the plan (Claude)

Romaric: "My Pizza Night" was a template name editable only from My bake, the top of the Recipe was not tight, and moving Start Dough meant leaving the Recipe for the timing screen.
- The Recipe opens on one editable title (`BakeTitleField`, `data-bake-title`) and one line (`data-bake-summary`: quantity · style · weight of one ball, `eachPizzaShort`; the size chose the weight on the quantity step and is not repeated). An empty title shows the automatic name (`autoBakeTitle`): pizza by the bake hour — "Pizza night" from 5pm, "Pizza lunch" from 11am, "Pizza brunch" earlier (FR Soirée / Déjeuner / Brunch pizza) — bread by what is made, then the day ("Pizza night · Sat 14 Nov"). Typing a name saves `bakeName`; clearing it returns to the automatic one, which also names the calendar export. The "Bake name" field in My bake and the quantity link in the header are gone.
- On Your plan, the first step is a row under its day like every other step; Start Dough (and Make Poolish / biga in Custom) has a tappable time. It opens the same editor as the timing screen, inline under the row (`planInline` on SchedulePicker, `inline`/`focusId` on ScheduleKeyTimings: only that step, no day heading, no clash list). "Update recipe" applies the new time and regenerates the recipe. No "Plan updated" box after an inline edit: one line under the row (`data-plan-note`) says "Recipe updated.", names the yeast only when it changes by a tenth or more (`yeastChangeMatters`; a few hundredths of a gram is inside scale and dough noise), and adds "Your calendar has the old times. Update calendar" only when the plan was already exported and now differs (`calendarOutdated`). Close leaves the plan as it was.
- The "Plan updated" box for other re-plans (an edit in My bake, a yeast override) is one line too: only the times that moved, no "(was …)", no "Bake stays", yeast by the same tenth rule, the calendar line only when outdated, and OK. "See the new times" is gone: the plan is on the same page.
- Simple has no "Change times" link; Custom shows "More timing options" and sourdough keeps "Change times" (the starter has its own scheduling). Past steps and a started bake are not editable inline.
- One SchedulePicker instance at a time: the setup steps render nothing while the inline editor is open.
- Editable times carry a small pencil after the underlined time (the same mark as the title), and the plan's time column widens to 6em so every label still starts on one line.
- Recipe hierarchy follows the site: the bake title uses the page-title style (serif 28px, `.bh-page-title`), "Dough ingredients" and "Your plan" the section-title style (`.bh-section-title`, sans 18px); the ingredient rows keep their size. Baker's % in Custom: per row for a direct dough. With a poolish, biga or levain, Custom opens on "Whole dough" (`data-whole-dough`, open, the overall formula with the % column) before the stages, as professional formulas are written; the stages carry weights only, and the title carries no hydration (the water line says it). Simple keeps "Whole-dough totals · flour" closed under the stages, without %.
- `tests/mobile/recipe-inline-times.spec.cjs` (CI) covers the title, the summary, Simple Start Dough in EN and FR, and Custom poolish.

# 12 November 2026 — a quiet water line (Claude)

Romaric: "Use a mixer" under Water asked a casual baker to revalidate the calculation, and "how to get it" with no ice said nothing useful. The recipe and Start Dough now show one water line (`waterGuideLine`): "room temperature, about 21°C", "about 21°C: 120 g from the fridge + 287 g at room temperature", "lukewarm, about 30°C", or "at 15°C, with 53 g ice". The "how to get it ▾" toggle appears only when the line has steps (ice, or a measured water source). The "Water · hand kneading" caption, the Use a mixer / Knead by hand switch and its replan path (`changeRecipeMixer`) are gone; Simple assumes hand kneading silently, Custom sets the equipment.

# 12 November 2026 — the empty bake time opens on the best day, at a meal time (Claude)

The native picker opened on "now" (6:14pm today). An empty bake time now opens the picker on the style's preferred fermentation (preferredColdH or coldH, plus rtH, from STYLE_FERM_DEFAULTS: about 50 h for a Neapolitan) at the nearest 7:00pm for pizza or 10:00am for bread, never before the earliest workable bake. The field still reads "Choose date and time" until the baker confirms; on a phone, confirming the picker without moving it keeps the opening value (blur on a coarse pointer applies it).

# 12 November 2026 — a busy-time clash is asked once, when the recipe is created (Claude)

Romaric walked pizza at 7:30pm with work hours: he answered the clash on the bake time, chose Customize my bake, and Custom's bake-time step asked again with the full editor (clash card, a per-step "I can cover this step" list, timeline warnings). He asked for the question once only. Now:
- The bake-time question never shows a clash inline. Generate my recipe (Simple) or Create my recipe (Custom's bake-time step) opens a "Before your recipe" sheet with the one card (Bake at … / Keep … · I'll handle these steps / Use the calculated yeast amount / Change my unavailable times) and Not now; answering creates the recipe. The Bake time edit from My bake does the same on its Back button.
- Customize my bake from the bake time asks nothing; the question comes once, at the end of the customize steps, about the plan as customized (a poolish moves the steps, so an earlier answer would have been about other times).
- Custom's bake-time step is the same question as Simple's when Custom was reached from the bake-time question (`customBakeQuestion`, persisted). Sessions that reach it otherwise keep the full editor. "See the plan →" opens the full editor when the sheet cannot settle the plan.
- `tests/mobile/custom-bake-time-question.spec.cjs` (CI) walks both paths.

# 12 November 2026 — toppings in the planning (Claude)

Romaric: plan both (dough and toppings), then buy, then prepare, without extra buttons. For pizza and breads with fillings the route is now Recipe → Toppings (optional; "Fillings" for bread) → Shopping list → Preparation → Baking & serving.
- Recipe bar: "My choices" · "Toppings →". Toppings bar: "Back to Recipe" · "Shopping list →" (works with none chosen; with a selection the left shows "My selection · N"). Shopping bar: "Back to Toppings" · "Go to preparation →".
- Removed: the toppings invitation inside the Recipe (it split the ingredients from the plan), "Add toppings — optional" at the top of the Shopping list, "Choose toppings" at the end of Preparation, and the duplicate "View shopping" in the selection sheet.
- Kept: "Toppings · Optional" in Sections (it now returns to the section it was opened from) and "No toppings planned? Pick pizzas" at the oven.

# 12 November 2026 — one route through the app (Claude)

Romaric picked option A on all six cards of the journey map (artifact "Baker Hub Journey Map"). Rules: each section does one job; every section's bottom bar goes back one section (left) and on to the next (right); a changed choice returns to where the baker was; times change only from the plan; customizing continues the bake. Shipped:
- My bake holds the choices only (the Next / Bake / Open preparation card is gone; Preparation already opens on the next step).
- "Customize my bake" in My bake switches to Custom in place and stays on the list, which gains Equipment, Flour, Yeast & preferment and Fine-tune rows; "Use the recommended settings" switches back. The old "How would you like to set up your recipe?" screen is removed; any route that lands there goes to the bake time (or the style).
- The Bake time row in My bake asks only the bake time and busy times, then "Back to …" (or "See the plan →" when the new time needs a decision). "Change times" on the Recipe's Your plan, and Adjust timing in Preparation, open the full timing editor. (Superseded 13 Nov: Start Dough and the preferment now move inline on Your plan. Superseded the same day: Custom's first-time bake-time step now asks the same single question too — see the entry above.)
- The Recipe has no in-page "Go to Preparation" button; Shopping's bar leads there. Preparation's bar goes back to Shopping list, Baking & serving's to Preparation. The route stays linear; Sections jumps anywhere.
- Busy times: "When are you busy? (optional)" / "We won't plan any hands-on step at these times."
- The flash after Generate is fixed: the ingredients chunk is fetched during setup and holds its height while it loads, so the plan never shows above it.
- `tests/mobile/journey-route.spec.cjs` (CI) walks the whole route in EN and FR.

# 11 November 2026 — starter temperature in the water calculation (Claude)

Romaric's decision: consider the starter's temperature. Its flour and water were already counted (inside the dough totals, at room temperature). Now a fridge starter that goes into the dough without another feed counts at its warmed temperature: 41 of 192 fridge-starter plans in the sweep do this, 0.5–1.5 h after removal. Water rises about 1–2 °C (e.g. 22 °C kitchen, 1.5 h out: starter about 17 °C, water 16.9 → 18.0 °C). A measured temperature in Fine-tune still wins. Test: `tests/starter-temperature.test.cjs`.

# 11 November 2026 — final UX audit decisions shipped (Claude)

Main `0a6ab53` (#88) and #89. Decision page 2 (25 items, Romaric's picks and comments) implemented. What changed, by area:
- **Recipe:** water reads "about 21°C · how to get it ▾" (ice, when needed, on the same line; method behind the toggle); the yeast row has its spoon and "how to weigh it ▾" (dilution, fresh-yeast equivalent inside). Stages show directly (no "Ingredients by stage" toggle); totals are "Whole-dough totals". "Your plan" is grouped by day, same-time rows merged, times rounded to 5 min; it ends with one "Have everything? Go to Preparation →". The bottom bar is "My choices" · "Shopping list →".
- **Preparation:** Start Dough uses the same water/yeast pattern; batches are one "For each batch" list (a table when portions differ) with no per-batch tap; final rise says the poke test in plain words and gives the preheat clock time; "Add to my calendar" and its "outdated" note live on the Preparation summary only. Batch yeast keeps three decimals so the guide matches the recipe.
- **My bake:** opens on a plan card (Next / Bake / Open preparation). No Mode row (a quiet "Switch to Custom/Simple" link instead); Simple lists only values the baker chose; no "suggested" tag.
- **Setup:** Save in the header only once a recipe exists; busy times read "When are you busy? · No steps then."; clash options are equal cards and the lead sentence starts with the baker's time; quantity shows the size under the count with an inline "Adjust" weight field (Simple too); breads are named by what they are (`app/utils/breadNames.ts`: "Ma brioche · 2 brioches", "Quand enfourner la brioche ?").
- **Stale and updated plans:** a stale section shows a card naming the change with "Keep [old value]"; the section stays visible, dimmed and inert; updating returns to that section. "Plan updated" lists every key time that moved and changed amounts (yeast, flour) with "See the new times".
- **Back wording:** "Previous step" in setup, "Back to my choices" when editing, and "Back to Recipe / Shopping list / Preparation / Baking & serving" (FR "Retour à Recette / Courses / Préparation / Cuisson & service") between sections, including the existing-base journey.
- **Calendar:** steps within 20 min share one event and one alert (`mergeCloseEvents`); a group keeps its first step's id; folded steps are cancelled like removed ones.
- **Journal:** before the bake an entry shows the plan ("Already baked? Rate it now" reveals rating, note, photos); buttons "Open my bake" and "Bake again next week (date)".
- **Shopping and toppings:** "1 sachet (7 g)" (FR 5,5 g) with "you'll use X g"; spoon notes read "3–4 tbsp per pizza"; "you may have it"; "Ingredient names for:"; "7 pizzas chosen for 6 dough balls"; "Pizzas suited to:"; "5 min prep".
- **Wording:** yeast from 1 g shows one decimal (4.5 g); eggs show a count; brioche/viennois show an optional egg-wash line; French steps "Pointage", "Pointage au froid"; brioche reasons sit under « Pourquoi ? » (`splitLineWhy`).
- **About this plan (Custom):** the curve (mounted only when opened), the hands-on steps and one sentence; durations read "14 h 20".
- **Engine (ux-25):** a fridge-kept starter needing revival is no longer fed "now" for a distant bake. When the bake is more than 96 h past the earliest feed, the revival starts in time for its cycles, the dough and 12 h, at a time whose removal and revival feeds avoid busy periods; nearer bakes are unchanged. Sweeps: fridge-starter 160 + 12 long-horizon (CI), closing-levain 18, feasible-fallback 16, starter-pct 277, peak-consistency 172, 0 violations.
- **#89:** the first planned feed is "Refresh feed" (intermediate only between two feeds: `starterFeedLabelFor`); the "Where you are" sheet reads equipment and yeast in sentence case per part; Nights on-off-on-off is stable across 36 poolish scenarios and guarded in `poolish-storage.spec.cjs`.
- **Sourdough round-trips:** CI on `0a6ab53` shows 0 card and 0 data divergences for nights, location, weekdays, rye, maturity, age, ratio and tang in both ratio modes. The §7 "blocking soft launch" item is closed.

Still open for Romaric: sourdough starter in the DDT balance (are its flour and water already counted?). The project instructions on claude.ai still contain the GitHub token and stale facts; this entry lists what changed.

# 3 November 2026 — fridge-kept starter no longer sent "Into the fridge" (Claude)

- Root cause: scoring and display computed the intermediate refreshes separately. `computeIntermediatesForCandidate` (scoring, `computeNonPathBFridgeTimes` → `renderFridgeInMs`) used the candidate's ratio; the event builder recomputed them with the current `nextFeedRatio` state and its own guards, so it could drop a refresh the winner was scored on. The fridge_in then sat at that unseen refresh's peak: a starter already in the fridge was told "Into the fridge Wed 4:05pm", with the chart showing it at room temperature.
- Fix: candidates store `renderIntermediatesMs`; the winner's list is mirrored into `_renderIntermediatesMs` and rendered as-is (the same single-source pattern as `renderFridgeInMs`). Scoring ≡ display for intermediates by construction.
- Regression: `tests/roundtrip/fridge-starter.mjs`, 160 cases (18/22/26/30 °C × fed yesterday…week × 24–96 h × Nights on/off) through the real picker; before the fix 9 violated (all +72 h with Nights), after 0. Added to the starter-feasibility CI job.
- Simple sourdough: no plan-state, peak warning or "Are you at work?" prompt before the starter is described; the Simple card keeps its own hydration sentence (no duplicate notice).

# 3 November 2026 — sharper journey after live review (Claude)

Live perception review (5 journeys, 390 px) plus the 8 open items. Done:
- Setup sheet: Quantity reads "To choose" until the baker sets it (no "suggested" value at the start).
- Bake time: the plan-state line says why a time fails (the step and time that clash with work/night/unavailable time, dough not ready, not enough time, preferment can't be ready; sourdough uses the starter candidate's own message) instead of "Preparation needs another available time". Suggested-time chips all carry a day when the list spans days.
- Starter hydration assumption moved from the top of the bake-time step into the starter card, in quieter text.
- Custom levain gets its Starter step back with the real questions: the page renders one scheduler element (`renderCustomScheduler`) with `schedulerSection` 'starter' on step 8 and 'plan' on step 9; only one step is mounted at a time. Simple and non-levain Custom keep 'all'. The fridge question now asks "When was it last fed before going in the fridge?".
- Fine-tune grouped: Ingredients (hydration, salt, oil, sugar, starter or yeast amount) then Mixing and dough (dough temperature, allowance, measured temperatures).
- Presets item: already resolved — Custom forward buttons require a tap, and the sheet marks unconfirmed values "suggested". Water 49/50 g item: no 50 g threshold exists any more (enthalpy water split).
- Recipe: dilution instruction subtracts the ice shown on the water line (`waterSplit` shared); levain recipe shows flour without a misleading 90 %, starter % beside its weight in Custom, same font as other weights.
- Fine-tune help: hydration explains when the calculation moves outside the style range; sugar note no longer starts with a stray "Classic.".
- "Made now" appears only from 30 minutes before the planned preparation (all methods).
- Levain is no longer badged "Recommended" on yeasted styles; poolish storage sits inside the poolish option with corrected copy (6–14 h).
- One name per event: Start Dough, Make Poolish / Make Biga, Bake; starter events "Refresh feed", "Into the fridge", "Out of the fridge".
- Hand kneading no longer shows a one-batch capacity card; sourdough's "feasibility depends on your starter" hint shows only before a time is chosen; Yeast step explains why sourdough is disabled.
- French: "Heure de cuisson →", "Napolitaine classique", "d’eau", typographic apostrophes, "Boules au réfrigérateur", "Non, je suis chez moi", guide disclosures named once.
- CI: the sourdough round-trip harness waits for the later-bake search to finish before comparing card text.

Open (engine, needs the sourdough sweep): [fridge_in item fixed — see entry above]; a 15-minute later bake can move the fridge exit by 1h45 (warm-up math, explain or smooth); step durations off the quarter grid (autolyse 7:13–7:15, rest 5h 9m). Also open: small-dose help for preferment yeast under 0.5 g; oil/sugar fields for pain au levain; two stacked primary CTAs on Recipe.

# 3 November 2026 — starter % re-times the levain bulk (Claude)

- Romaric's decision: a baker-entered starter % changes the timing, temperature-sensitive, correct when the starter lives in the fridge.
- `starterBulkFactor(pct, kitchenTemp, flourStrength)` = Craig hours(p) / Craig hours(p₀), p₀ the engine's recommended mid % for that kitchen (20–25 / 15–20 / 10–15 % bands, flour-strength scaled), p clamped 5–30 %. Exactly 1 without a choice, so default plans are unchanged.
- Temperature: through p₀ (the band) and the bulk it scales (`sourdoughBulkH`, 5 h at 22 °C, Q10 2). Craig's own temperature extension is a growth-rate ratio and cancels in the ratio.
- Fridge: cold phases are not scaled — by the Gänzle et al. (1998) curves Craig uses, an hour at 5 °C does ~5 % of an hour at 24 °C — so the cold retard gives way and the bake time holds. A fridge-kept starter is refreshed to peak at room temperature before every mix (all candidate families end in a feed), so storage changes readiness, not the dough rate.
- Wiring: `buildSchedule(…, starterFactor)` → `buildSchedulePhases`; `ScheduleDraftInput.starterFactor`, `ScheduleRepairInput.starterFactor`; the solver adds `starterBulkDeltaH` to every sourdough `rtH` and `minTotalFermH` window, so scoring, card and chart share one bulk. Fine-tune shows "Starter (% of flour)" for levain; the recipe uses it (`sourdoughGuidance` override). Explicit edits go through `planReplanPending`; sourdough replans through `replanCurrentSchedule` only when the starter inputs are complete.
- Tests: `tests/starter-pct.test.cjs`, `tests/mobile/starter-pct.spec.cjs` (fridge and room starters).

# 3 November 2026 — Custom expert controls and yeast re-timing (Claude, PR #45, #46)

- **Poolish storage** (Preferment step, Custom): "Choose to fit my timing" (planner compares fridge and room, as before), "In the fridge", "At room temperature". An explicit choice limits the solver's comparison to that storage. Saved as `poolishStorage`.
- **Flour storage** moved from Kitchen to Flour: "Usual flour-storage humidity" and "Flour kept in the fridge" appear on the Flour step once a flour is chosen. Kitchen holds temperatures and water only.
- **Levain styles skip the one-option Starter step**: levain is adopted automatically; the bake-time step is titled "Bake time and starter", where the starter questions already sit next to the feed timing. (Moving those questions to their own step needs a SchedulePicker split; not done.)
- **Yeast amount** (Fine-tune, Custom, direct commercial dough only): entered in the baker's own yeast, stored as IDY `yeastPctOverride`. The plan is re-timed at the same bake time: `fermentationHoursForYeast` (utils.ts) inverts `fermentationBudget` through the real `buildSchedule` and cooling exposure, so the dose recommended for a window times back to that window (round trip exact at 24 h/22 °C, 10 h/28 °C, 18 h/20 °C). The solver centre, readiness window, chart zones and availability search use the ±10 % budget band around that length. The recipe shows the entered amount; the existing budget note reports any residual drift (availability, "now"). "Use the calculated amount" undoes it. Preferments and levain keep their own models.
- **Replan flag**: yeast amount and poolish storage are edited on steps where the bake-time scheduler is unmounted. A change-only effect never saw them in production (dev StrictMode's double effect hid it). The page holds `planReplanPending`; the scheduler replans on mount or change, unfreezes a resumed plan for that explicit edit, then clears the flag.
- Tests: `tests/yeast-override.test.cjs` (round trip, direction, displayed amount, unreachable amount), `tests/mobile/yeast-override.spec.cjs` (more yeast → later start, undo restores, bake time unchanged; also run against the live site), storage-choice unit test, levain draft recovery spec updated.

**Starter % — researched, then implemented the same day (see the entry above).** It matters: two independent data sets agree that halving the starter adds about one microbial doubling time, roughly 3–4 h at 23–24 °C, which is comparable to the whole room-temperature bulk.

| Starter % (of flour) | Craig, pizzamaking.com, 23.9 °C, ready to bake | Sourdough Journey, 23 °C, 100 % rise | Sourdough Journey, 21 °C, 75 % rise |
|---|---|---|---|
| 5 % | 15.5 h | 15.5 h | 17.5 h |
| 10 % | 11.8 h | 14.0 h | 15.0 h |
| 15 % | 9.6 h | 11.5 h | 13.0 h |
| 20 % | 8.0 h | 9.5 h | 11.5 h |

- Craig's regression (TXCraig1, pizzamaking.com, Jan 2013, real-world doughs at 75 °F, 65/70 °F held out as a test): `Hours = −5.368 × ln(starter fraction) − 0.6014`; temperature extended with the Gänzle et al. (1998) C. milleri growth curve and a LAB curve weighted 50 %. Same author lineage as the yeast engine (Craig's model v1.1).
- The Sourdough Journey Bulk Fermentation Timetables V1.0 (2023): over 60 controlled 100 g batches, 90 % bread / 10 % whole wheat, 2 % salt, starter fed 1:2:2 and used near peak.
- Today the engine's levain bulk depends on temperature only (`bulkH × 2^((22 − T)/10)`, 5 h reference at 22 °C); `sourdoughGuidance` picks the starter % from temperature (and feed-to-mix) but the schedule does not read it back.
- Proposal for Romaric: scale the levain room-temperature bulk by Craig's ratio, keeping the engine's own calibrated 5 h endpoint and Q10: `bulk(p) = bulk(p₀) × (−5.368·ln p − 0.6014) / (−5.368·ln p₀ − 0.6014)`, p and p₀ as fractions, p₀ the recommended mid starter %, p clamped to the engine's 5–30 %. Example at 22 °C: 10 % instead of 22.5 % → 5 h × 11.76/7.40 ≈ 7.9 h. This is sourdough-solver engine work: follow the peak-model invariant and the matrix sweep in CLAUDE.md, and keep scoring, card and chart on the same bulk.

# 3 November 2026 — one name per step and event (Claude)

- The timing step is "Bake time" everywhere (pill, step picker, review row, forward buttons); FR "Heure de cuisson". It was Timing / Plan / Your baking plan.
- The Custom leavening step is "Preferment" ("Which preferment?"); for levain styles (pain_levain, sourdough pizza) it is "Starter" ("Your starter") and only offers levain.
- Events: "Make Poolish", "Make Biga", "Start Dough" in the guide titles and the Preparation summary; the summary's last line is "Bake · <time>". FR keeps Préparer le poolish / Préparer la biga / Pétrir la pâte / Enfourner.
- Disabled forward buttons name their destination ("Yeast →", "Preferment →") instead of "Choose a method" / "Continue".
- A single flour shows "Change flour"; the number appears only with a blend.
- The bake-time summary row starts at the preferment, not the mix ("Wed 10:45pm → Fri 7:30pm").
- Availability is "unavailable time(s)" in the summary (was "busy window").

Still open from the Custom review (updated in the entry above): starter questions live on Bake time for levain (moving them needs a SchedulePicker split), starter %, water preparation on Fine-tune.

# 2 November 2026 — journey polish after live review (Claude)

A live perception review rated Simple 6/10 and Custom 5/10. This change addresses the 8pm Weekdays + Nights case and Simple's post-recipe clutter:

- The Simple decision card names the busy time ("Your dough needs to leave the fridge at 4:15pm, during work hours."; "This plan needs you 5 times while you're at work."). Offers that move to another day say why ("A day later, so the steps fit your free time · start Tue 3 Nov · 6:15pm"); same-day offers name what moves, with its day when different. A hint explains the disabled Create. Accepting confirms "Moved to 8:15pm. Undo". The redundant "Change my unavailable times" link is gone (the chips sit just below).
- Simple asks once when steps fall in weekday working hours and no work hours are set: "Your plan has steps during the day on Wednesday. Are you at work then?" (Yes adds work hours, No dismisses).
- When the baker keeps a time with someone at home, the Preparation summary says "Someone takes the dough out of the fridge · <time>".
- Custom shows a clash once: the suggested-times list above the plan only appears before a bake time is chosen; the final fridge removal is not repeated in the cover list; "Review affected times" scrolls to the conflict and focuses it.
- Fine-tune no longer repeats oven and mixing (asked once, on Equipment).
- Plainer copy: yeast measuring box and dilution (rounded to kitchen-scale grams, keeps the aliquot water instruction), mixing step ("Add the yeast and salt", "Knead by hand until smooth and stretchy"), ready-when, merged duplicate sticky-dough FAQ, plain warm-dough answer, Customize card ("Set your own equipment, flour, leavening and hydration").

Next (agreed, not in this change): one name per event/step across pill, heading, summary, buttons and Preparation; Custom reorder (starter on the leavening step for levain, poolish room/fridge choice, starter %, yeast override, Kitchen holding temperatures only).

# 2 November 2026 — Simple journey rework (Claude)

User tested the live Simple journey on iPhone and found the timing step unusable: an 8pm bake with Weekdays + Nights showed "Your plan fits at this baking time" above alternatives (it did not fit), then after Create the same conflict appeared four times (offer buttons, fridge card, "Other steps" list, "I can cover this step" rows, timeline notes) and the recipe repeated the timing. User decisions recorded in this change:

- Simple asks what, how many, when and unavailable times only. The kitchen temperature field and its confirm button are gone from Simple; 22 °C (or the remembered value) is assumed and shown once, editable, in the Preparation timing summary. Custom asks it openly on its Kitchen step.
- Simple never shows a repair workshop. When the requested bake clashes with availability it shows one decision card: what clashes, "Bake at <nearest verified time> instead" (primary) and, when the only clash is the final fridge removal, "Keep <time>: someone takes the dough out at <time>". Create stays disabled while that card waits. Other kinds of conflict (for example mixer batches) keep the existing explanation so Simple is never a dead end. Custom keeps the detailed panel.
- The recipe page shows only the recipe: no start/bake line and no Adjust timing (both modes). The Fermentation container section is Custom-only.
- Preparation opens with the timing summary (first action, into the oven, Simple's kitchen assumption, Adjust timing).
- Custom now opens on Equipment (oven, then mixing), then Kitchen, Flour, Method, Yeast, Fine-tune, Plan, matching the review list. Fine-tune is grouped with the dough. Back from Equipment returns to the bake time before a recipe exists.
- Fixed copy: the suggestions label reads "These baking times fit your plan:" (it previously claimed the current time fitted).

Verification: tsc, i18n check, 594 unit tests; affected mobile specs updated and run locally in Chromium (not WebKit) at 390 px against the dev server. Pre-existing Chromium-only failures on unchanged code: nav-v2 "editable weight and sequential equipment", bake-execution "post-preferment overdue mixing". macOS WebKit CI and a physical iPhone check are still required.

# 2 November 2026 — Wave 2 follow-up

Wave 2 revises overnight preparation guidance, small yeast measurement advice, French and English bread copy, timing notices and temperature warnings. Hot poolish requires a validated, scheduled chilling action before recipe water calculations credit cooling. Earlier snapshots without that action retain the actual warm-poolish estimate.

The thermal model is a calculation, not a physical bake trial. Automatic rebalancing for yeast-floor-limited long schedules, real iPhone verification, a native-reader pass and kitchen trials remain open. See the PR and report for final verification and deployment status.

# 2 November 2026 — closing review of PR 38

The review on production commit a5ebe78 found dead ends with weekday and night blocks, inconsistent results after date edits, and a mismatch between poolish warm-up and recipe water temperature. The follow-up release uses the complete preparation schedule to assess conflicts and searches later oven times with a movable mix. Covering an action applies to that occurrence. The warm-up must use the baker’s mixer and target dough temperature.

The closing brief scopes this release to Wave 1. Its kitchen trials, physical iPhone checks, native French reading and Wave 2 changes remain separate. The exposed credential reported in external project instructions requires its owner to rotate it. Repository CI and branch protection are separate controls. See the pull request for the results of the 18 starter cases, the 4,608 dough schedules, the edit histories and the mixer comparison.

# 1 November 2026 — PR 37 follow-up

The follow-up review found additional plan-order, availability and editor failures on PR 37. Its runtime observations supersede the earlier response document's claims about night avoidance, carry-over, forward labels and French completeness. Record the final follow-up PR, tested commit and production deployment here after release.

- Validate complete plans, including starter feeds, against event order and availability. Rejected recommendations need an actionable later bake suggestion. Physical starter readiness still requires observation.
- Simple assumes hand kneading and offers an inline equipment change beside the water calculation. Changing to Custom preserves the current setup.
- Recipe edits should return directly to a regenerated recipe when valid. Keep a no-op edit silent.
- Custom's chart labels the estimated starter peak from the same event used to draw its curve. Manual timing controls must retain explicit baker intent.
- Translation checks cover parity and literal useTranslations calls resolved by lexical scope. Dynamic keys still require runtime coverage.
- Preparation contains one mixing sequence. Bread-specific guidance excludes pizza FAQs. The final cooking stage offers a return to the recipe without implicitly marking cooking complete.
- The fermentation budget reports estimates outside 90–110% after dose bounds. Enriched-dough calibration and a physical comparison of cold-retard yeast doses remain open. Do not claim published calibration from the simulation.
- Physical iPhone Safari, home-screen launch, safe-area and keyboard checks, authenticated account flows and kitchen trials remain unverified.
- No GitHub token pattern was found in current checkout Markdown. External project instructions and historical commits were not included in that claim.

# 1 November 2026 — live journey review

PR #37 (`codex/nov-live-review`) implements the review on top of production PR #36. See PR #37's exact-head checks for release status. Production previously verified at `1736d2ac827a6a73a5c05b3cab956534b08ec70a`.

- My bake collects family, style, yield, oven time and availability before the baker chooses Simple or Custom. Show the preparation plan after that decision. Rubriques contains the five destinations; the step pill provides local navigation.
- Simple uses method-neutral kneading cues. Equipment belongs in Custom. Disclose the assumed equipment beside water-temperature and capacity estimates. Distinguish confirmed choices from suggested settings.
- Use Figtree for interface text and Georgia for display headings. French starter text uses *rafraîchir* and *pétrissage*. User-visible clocks, dates, durations and weights use the shared locale helpers; machine input values stay in native HTML formats.
- Restore only steps supported by the chosen method. Recipe edits must return to a valid updated recipe or open the specific setting that needs attention. Preserve actual preparation history and the baker’s explicit timing overrides.
- Test starter inputs and block toggles at 24, 36 and 48 hours, including no blocks. Keep hard unavailability separate from the preference for waking-hour actions. A later bake suggestion must explain which action becomes feasible.
- Commercial-yeast dose, sourdough bulk, starter build and poolish temperature calculations have dedicated numeric checks. The comparison grid tests model consistency; calibration against physical bakes is separate.

# Release verified — flour filters above results — 26 October 2026

PR24 merged as 8fe56a8d0da06a0f4c40c4339f94652301b43ada. Final head 8a4ac56ff78a59236d20bb87c757f1401e7356e9 passed CI40260565246: 510 unit/component tests, production build, scheduling checks and 532 mobile WebKit checks (133 each at 320/375/390/430px). Initial runs exposed test lookup and scroll-timing measurement issues; both corrected. One existing poolish reload test failed once and passed in the final run. All four final jobs succeeded, including the delayed 430px runner. Mobile screenshot reviewed. Production dpl_37SKDHZ9d411QExnkLT6BvvA2a96 is READY at the exact merge SHA with www.bakerhub.app and bakerhub.app aliases. User explicitly authorized adjustment, push, merge and deployment. No physical iPhone validation claimed. This supersedes pending status below; documentation-only follow-up changes no application code.

# Flour filters above results — 26 October 2026

User authorized adjustment, push, merge and production deployment. Both primary and additional flour catalogues now place compact expandable Brand / Type / Country filters between search and results. Active values stay visible in the collapsed summary. Scan and manual entry are separate below the list. Selection and blend calculations are unchanged. Updated markup assertions and FR/EN mobile coverage exercise filter ordering, applying and clearing a type, visible active summaries and subsequent second-flour selection. Local 510 tests pass; build, mobile CI and production verification pending. This supersedes PR21’s below-results More options placement.

# Release verified — simple first-flour selection — 26 October 2026

PR23 removes redundant Flour 1 / Choose flour 1 headings while only one flour is selected; numbering remains for blends. User explicitly authorized publishing. Merged as ee7a8b1f9cbc185ee2941aaada0bfb02754a0cd9 after CI40253492152 passed all four width jobs: 510 unit/component tests, build, sourdough checks and 532 mobile WebKit checks (133 each at320/375/390/430px). Tested head58bff72f59413af147c140b1e386f58f903b47d4. Production deployment dpl_BxKdijqhSpHnH2CNkK31eHtNxeXc is READY at this exact merge SHA with www.bakerhub.app and bakerhub.app aliases. No selection/calculation changes and no physical iPhone validation claimed. This documentation-only follow-up changes no application code.

# Release verified — mixing batches — 26 October 2026

PR22 merged as ca31a37caada59ed719b6a39b4e86f009a1e7204. Final CI40251280865 passed all four macOS WebKit jobs on head084268e056c7c8d69b9dcf7c781fd7e5f1e13e11: 510 unit/component tests, build, sourdough round trips and 532 mobile checks (133 per width at320/375/390/430px). Local/remote treec36099b41af43f9068965fa24fb6dfd1ddc88663 matched. Screenshot reviewed. Initial run failed two legacy selectors/expectations per width; updated to the intended non-mutating Adjust behavior and all final checks passed. Production dpl_2WZtpGz7fEuer5Z4HYNwK3qTox5p is READY at the exact merge SHA with www.bakerhub.app and bakerhub.app aliases. Saved explicit overrides remain; Use recommended restores automatic mode. No physical iPhone validation claimed. This supersedes pending status below; documentation-only follow-up changes no application code.

# Mixing-batch control correction — 26 October 2026

User authorized implementation, push and merge. Opening Adjust now changes only disclosure state, never sets two batches. Multiple recommended batches expand automatically. +/- controls and a temporary text draft allow clearing/replacing the count; invalid entries revert on blur. Explicit overrides persist; Use recommended restores automatic capacity/quantity updates. Summary distinguishes entered and estimated capacity. Flour-target setup mass uses calculateRecipe with a provisional schedule rather than an unrelated piece-weight estimate. Final recipe calculation remains unchanged. Added FR/EN component interaction and mobile regression coverage. Verification/publication pending.

# Release verified — second-flour cleanup — 25 October 2026

PR21 merged as cfb333e935cd17e859179ad7fd25c76e08c75266. CI40202142750 passed all four macOS WebKit jobs: 507 unit/component tests, production build, sourdough round trips and 524 mobile checks (131 each at320/375/390/430px). Tested head03f71766e85aaceaf4aa9677d72d602457bc742c; local/remote source tree05df4d92aadd33ac8e2347320266f739cf4a65af matched. French and English375px screenshots reviewed. Production deployment dpl_AqZ7DUMQgHnURKvzKEBHMyBJaKRW is READY at the merge SHA with www.bakerhub.app and bakerhub.app aliases. This supersedes pending verification below. No physical iPhone validation claimed. This documentation-only follow-up changes no application code.

# Second-flour panel cleanup — 25 October 2026

User requested a simpler second-flour picker from an iPhone screenshot. Change actions now sit inside selected product cards (including slots 2/3). The add-flour panel starts with a concise search and suggestions labelled by flour type; repeated choose/retained/optional/proportions copy is removed. Filters, scan and manual entry remain under More options below the suggestions. Existing selection, cancellation and blend percentages remain unchanged. Both French and English are updated. Local 507 unit/component tests passed; final build and four-width mobile checks are being verified before publication. This entry is not a deployment claim.

# Release verified — arranged fridge removal — 25 October 2026

PR20 merged as 08b4171d2b9bd3e20de6148bd6171f1634eb2704 after final CI40197450149 passed all four width jobs: 506 unit/component tests, levain round trips, production build, images and 524 mobile WebKit checks (131 each at320/375/390/430px). Tested head bf22f76cb3df542e6d91ba712d72fa10e144f6bd; source tree650d6351a921a1e54a4b8ea18aad251eeedbee9b exactly matched the locally verified tree. French390px screenshot reviewed: removal time, confirmation and later alternatives fit without obstruction; mobile hit-target/width tests passed all widths. Independent mounted tests additionally verified confirm/remount/Undo and non-resurrection in both modes. No physical iPhone or baking outcome validation claimed.

Production deployment dpl_6W4GFypgwuCTjTJ37GVwRHHQT6rT is READY at this exact merge SHA and Vercel confirms www.bakerhub.app and bakerhub.app aliases. This supersedes pending-release/upload notes below. User explicitly authorized push and merge once ready. This handoff-only follow-up does not change application code.

# Arranged final fridge removal — 25 October 2026

User approved a minimal contextual acknowledgement for the evening-party/work-blocker scenario, with UI/UX agent review. Only canonical standalone final dough removal can be arranged by the baker or someone at home. Confirmation is tied to exact removal and bake timestamps, keeps blockers and every phase time intact, and never waives preheating, mixing, balling or fermentation constraints. Earlier bulk removal followed by shaping is ineligible. Remaining conflicts are shown together. Inline Undo restores the conflict. The arrangement survives same-bake local/cloud snapshots, appears in Planning/Preparation, is cleared by changed committed timings and is not transferred to a rebake/new bake.

UI/UX and domain agents reviewed/implemented bounded parts. 506 local unit/component tests pass, including Simple/Custom, FR/EN, levain, exact confirmation/undo, overlapping blockers, unchanged phases, saved draft and stale commitment retirement. Final production build and TypeScript passed after the last UI correction. Ten new mobile cases cover FR/EN Simple/Custom confirmation, hit targets, reload, undo, changed bake time, stale saved confirmation cleanup and remaining preheat conflict. Local WebKit cannot run because host libraries are missing and system dependency installation is unavailable. User explicitly authorized push and merge once ready. PR20 is open on codex/arranged-fridge-removal; initial head8a861ea passed local506 tests/build and preview was READY. Independent mounted checks verified confirm/reload/Undo and non-resurrection. A defensive restore-completion revision now reruns stale commitment cleanup after hydration; ten new mobile cases cover the final feature. Final CI/merge/production verification pending; do not treat earlier head results as final. Physical iPhone and physical baking outcomes are not claimed.

Previous PR19 is verified merged into main as 1a52b6228c0e5cd4602cb7670dfb34c104ef9760; its older pending-merge note below is superseded. Production status was not reverified in this turn.

# Flexible balling around blockers — 25 October 2026

Scope explicitly limited to availability management and warning wording. For Neapolitan, New York and thin Roman pizza, when the preferred division slot is blocked, the planner may transfer cold bulk time into cold portions after the existing bulk development/folds. Existing no-blocker timing, total cold/RT accounting, final warming and minimum shaped cold duration remain protected. A 15-minute first cold interval separates fridge actions operationally; it is not a biological minimum. Available shaping is retained even if final fridge exit/preheat remains blocked; such plans stay invalid. Other styles retain existing cold-bulk minima. Style-based pizza timing also applies to levain pizza; this is not a promise that all sourdough timings are unchanged.

Independent source review: Modernist Pizza Kitchen Manual pp17,24,41 supports division after developed dough/bench rest and cold proof in portions, retaining tempering. Modernist Bread introductory ppxii–xiii supports preserving method-specific development/folds. These sources support flexibility, not identical cooling/fermentation kinetics for bulk and balls or experimental validation of all temperatures/flours.

Warnings use explicit action labels and distinguish final readiness/preheat conflicts. Later-bake options for a selected date now search the following six hours in half-hour steps, rather than today's next-four-day presets; suggestions remain fully validated and require explicit selection. No navigation, flour selection or equipment changes.

Independent tests cover 5,376 combinations (all24 bake hours,2/4/6/12/24/48/72/120h leads,18/24/28/32C,seven styles),48 mixer/quantity cases, exact screenshot regression and blocked final phases. Local495 tests pass, including actual Simple/Custom later-bake suggestion acceptance and levain pizza readiness checks (three supported styles,22/30C). Production build passes. Remote mobile CI pending. No physical iPhone validation. This branch is not yet merged/deployed.

Previous PR18 release: merged main1978992d9fd63a296961df84742d2c2379c83f7e; CI40183239187 passed482 tests and480 mobile WebKit cases, production verified READY. This supersedes the stale pending note below.

# Available preferment preparation — 25 October 2026

User explicitly requested a behavioral scheduling fix, tests and push. Fixed-bake search previously discarded every candidate when downstream availability prevented a complete plan, leaving blocked preferment preparation visible. It now retains an available preparation/mixing candidate within the supplied maturation bounds if only downstream availability remains unresolved. found/valid remain false, continuation stays blocked, baking time and explicit pins stay fixed. Initial commercial recommendation and availability/reset handling both consume this partial repair, shared by Simple and Custom. No temperature coefficients, fermentation windows or sourdough solver changes. Search still prefers a fully valid plan; fixed preheat conflicts short-circuit equivalent failed searches. New tests exercise 18/24/32°C, Neapolitan/New York/baguette, 18h/48h preferment targets, maturity rejection and explicit pins. These use supplied preferment windows, not an exhaustive biological model validation. Local build and all 482 tests passed; mobile CI pending. Not yet deployed.

# Single resume choice — 24 October 2026

Publication authorized explicitly after approval review. PR17 merged as a439474d3fb4d9678cbc4287f4958e5d5ed14374 after CI40080780891 passed all four jobs: 462 unit/component tests, build, scheduling round trips, image checks and 480 FR/EN mobile WebKit cases across 320/375/390/430px (120 per width). Tested head a054f5509c49a4545bbbd68002cfd53a26b75400. Production www.bakerhub.app verified READY on that exact merge commit, deployment dpl_366n2Aw364ps7hRmdK3zV2PoHMWo. This supersedes the pending/blocked notes below. Physical iPhone verification is unavailable.

User approved one Resume / Start a new bake card without a dismiss cross. Recovery now appears briefly for eight seconds after a new-bake decision and remains available through Menu → Restore previous bake, including after reload. Empty new starts do not become competing saved drafts. Local and account offers cannot overlap; account lookup results are ignored after a fresh start or category selection. Existing backup, progress restoration and cross-tab write protection are preserved. No recipe calculations changed. Updated FR/EN mobile scenarios cover the reported start/leave/return sequence, notice expiry and recovery after reload. Local unit/component suite passed 462 tests; build and four-width macOS WebKit release checks pending. Physical iPhone testing remains unavailable. This supersedes the persistent recovery banner and dismiss behavior documented below.

Local final verification: production build and all 462 tests passed. Mobile WebKit CI, push, merge and deployment remain pending. Automatic approval review rejected the GitHub source/handoff upload, requesting explicit current authorization to publish those files to the public repository. No retry or alternate upload route attempted after the explicit rejection. Current production remains unchanged.

# Custom kitchen and flour blends — 24 October 2026

Release verified: PR16 merged as13580e3404575beeb330a12e70894e9a7d6a53a8 after CI40062423613 passed462 unit/component tests, build, scheduling round trips, image checks and480 FR/EN mobile WebKit cases across320/375/390/430px (120 per width). Tested head5c8feae07e1b2d7ff43f783a16ca2736d15d122a. Production www.bakerhub.app verified READY on that exact merge commit, deployment dpl_Ex3GhWMHogAw8HGiegkQS3tn9SQt. This supersedes the pending notes below. No physical iPhone verification claimed.

User explicitly authorized production publication. Workspace maintenance removed the unpushed checkout; restored the approved changes from the recorded patches onto unchanged main a68f2af. New Custom bakes confirm remembered equipment then today's kitchen temperatures. Confirmation persists in the session; legacy resume stays settled. Flour editing names each slot, preserves other flour choices/ratios and allows cancellation. Additional-flour suggestions now use style and base flour strength/type with optional purpose labels and starting percentages, excluding selected products. Simple and calculation coefficients are unchanged. Previous local checks passed462 tests/build; rerunning before publication. Local WebKit is unavailable due to missing system libraries; use existing macOS CI. Release and live verification pending.

# Recoverable new bake — 11 October 2026

User authorized removing the repeated new-bake confirmation and deploying. New bake (banner or menu) and choosing a family from the landing page preserve one previous local draft with shopping/preparation/guide progress before resetting. A persistent bilingual Undo new bake action restores the previous choices, including after reload. Dismiss only hides the welcome offer. Cross-tab compare-before-write remains enforced for backup/reset/undo; storage failure blocks replacement. Account recipe/rebake replacement dialogs remain unchanged. No calculations changed. Unrelated stracciatella image excluded. PR15 merged as 604eddd4290b574b67e320cb3cb6e354dc314e1c. CI38127248456 passed458 unit/component tests,472 FR/EN mobile cases across320/375/390/430px, build, sourdough and image checks. www.bakerhub.app verified READY at that exact merge commit. Physical iPhone verification remains unavailable.

# Live release verified — 11 October 2026

PR14 merged into main as cc0a349a5fc7b5c3051217be7b6dc5eeac64eea1 after CI38123135381 passed all four width jobs:118 mobile cases each (472 total),456 unit/component tests, sourdough round trips, image checks and production build. Tested head d53f67b6cbfa5cc06694ed361c3235d4f08d5457. Vercel production dpl_AkCkELXL6TRD5SQUCqMkE2MJK9s4 is READY; www.bakerhub.app resolves to this exact merge commit. This supersedes all pending-release notes below. Simple/Custom setup, preserved choices and the scheduling corrections are live. Physical iPhone testing remains unavailable; mobile evidence is macOS WebKit at320/375/390/430px in FR/EN. Unrelated local stracciatella image modification remains excluded.

# Parallel mobile release checks — 11 October 2026

CI38121257030 reached the25-minute mobile limit before completing all472 cases. Trace identified a strict locator matching both the ingredient-stage summary and its nested Prepare the water summary; scope the tap to the direct child summary. Unit456 passed. Split unchanged mobile scenarios into four parallel width jobs (320/375/390/430), with distinct artifacts and fail-fast disabled, to finish every width without the monolithic timeout. No test removal or application-code change. Deployment remains pending all four jobs.

# Ingredient-stage assertion correction — 11 October 2026

CI38119547286 passed464 cases. The8 preservation journeys now successfully generate Recipe, but a global first Poolish text locator matches a hidden Preparation heading. Scope this assertion to the opened Ingredients by stage disclosure and explicitly assert it is open. All formula/flour/return-to-Custom checks remain; application code is unchanged. Full rerun and live deployment remain pending.

# Mobile fixture clock correction — 11 October 2026

CI38117916729 passed464 mobile cases; all8 mode-preservation failures advanced past the fixed flour assertion and reached a legitimately blocked past preparation. Artifact error-context confirms saved poolish12:40 versus test clock15:25, with disabled Continue and an explicit past-preparation warning. Resume this fixture at10:25 instead; fresh-creation clock and all preservation/outcome assertions remain unchanged. No application change or scheduling guard removal. Release remains pending the corrected full rerun.

# Flour restoration correction — 11 October 2026

CI37249618962 passed464 mobile cases and failed8 copies of the same unbranded-flour preservation assertion. Root cause: the bake-type defaulting effect checked brandProduct but ignored flourChosen, replacing explicitly saved bread flour with pizza00 during pizza restoration. Guard now respects the saved selection flag while preserving the legacy named-product guard and untouched-default behavior. Added an actual-effect regression for both bake types. Mobile assertions remain unchanged. Production remains pending a successful rerun. Unrelated local stracciatella image modification is excluded.

# CI corrections — 5 October 2026

PR14 head065f5fc completed CI37200570239 with454 unit tests, build and sourdough checks passing; WebKit444 passed/20 failed. User authorized corrections and rerun. Failures repeat three groups across four widths: selected-flour fixture incorrectly expected recommended flour (and revealed an actual French selected-flour English fallback); repeat-bake test awaited retired window.confirm instead of the HTML dialog; mode-switch test restored an impossible legacy mode-unselected setup state that correctly migrated to My bake. Corrected locale fallbacks, distinguish recommended/selected flour cases, use the current confirmation with preserved outcome checks, and start switching from Custom review using its Mode action. Full CI rerun required; no merge or production claim.

# Simple / Custom release — 4 October 2026

User explicitly authorized deployment, then confirmed pushing a review branch to run iPhone checks in GitHub CI before production. Scope includes the unpublished availability/poolish recommendation changes below. Base main verified as 15ae276. Publication and production status remain pending until verified.

Both modes offer guidance. Simple combines equipment summaries, approximate kitchen temperature and yeast into one Kitchen step, followed by Baking plan. Equipment stays editable; fridge temperature appears when refrigeration is involved. Humidity questions stay in Custom; deliberate retained values remain visible. Custom descriptions explicitly mention flour, preferment and dough percentages. Mode changes preserve selected flour, percentages, preferment method/storage/duration and use one shared calculation rather than changing the recipe silently. Flour buying identity and preferment stages remain visible in Simple. Existing climate and fermentation coefficients are unchanged.

Validation: production build including TypeScript/i18n passed; all 454 automated tests passed. New French/English mobile cases cover fresh Simple creation and Custom poolish → Simple → reload → Custom preservation. Existing navigation tests were adapted to the combined Kitchen step. Local mobile execution is blocked by missing WebKit shared libraries; dependency installation failed under environment permissions. Run macOS WebKit CI before production. No physical iPhone verification claimed.

# Availability recommendation refresh — 3 October 2026

Publication authorized by user at21:11 Singapore on3October: push and deploy these verified scheduling changes to production. Base main15ae276. Release commit and actual deployment status must be checked; earlier pending statements below are historical checkpoints.

User approved fixing automatic recommendation recalculation after availability changes and assessing earlier refrigerated poolish. applyAndUpdate now requests fresh recommendation seeding while retaining explicit timing overrides; it does not perform Reset or erase pins. Already-started preparation remains preserved. The actual handler regression covers Nights on/off/on/off, the reported 15:40 poolish anchor under a fixed-clock fixture, fixed bake, explicit mixing/locked poolish and past preparation. All 94 test files and TypeScript passed locally. No browser or physical-iPhone verification, push or deployment for this revision yet.

Subsequent user approval extends this revision: initial commercial preferment planning and availability/Reset now share recommendPreferment, comparing fully validated cold and room-temperature poolish using existing maturity targets/windows. Exact target durations are tried before tolerated durations; candidates rank by normalized target deviation, distance to recommended mixing, then cold as a deterministic tie-break, not a claim of superior flavour. Explicit preparation choices preserve storage; already-started preparation is unchanged. Removed the hardcoded evening convenience preference. Timeline exposes localized storage and duration without opening Edit. Storage and duration are saved atomically and participate in recipe invalidation and the accepted-plan marker. No biological constants changed.

95 test files pass, including actual availability-handler round trips, explicit pins, cold-out conflict rejection, cool/hot model fixtures and atomic storage persistence. Production build/i18n/TypeScript passed with isolated test Supabase configuration. Browser verification uses fixed 3 October 15:25 Singapore, 4 October 20:31 bake, Neapolitan/spiral/5C fridge assumptions; these are not recovered user inputs. At22C night blocking selects earlier refrigerated poolish. At32C a compatible room-temperature plan can mix before23:00, so refrigeration is not forced; initial browser expectations were corrected to reflect that valid distinction. Final narrow/standard WebKit results follow this checkpoint. No push, production deployment or physical-iPhone verification yet.

Final local WebKit: all8 cases passed at320/390px, French/English and22/32C, covering visible storage, night on/off recommendation round trip and reload with retained method/times. New file is included in the navigation CI selection. No browser page errors in these scenarios. Initial first-creation UI is not separately browser-tested; shared recommendation logic is used in source and build-checked. Still not pushed/deployed; no physical-iPhone claim.

# Resume choice — 3 October 2026

User approved simplifying the replacement warning after closing Resume and choosing Pizza. The local draft would be overwritten, so retain one short bilingual confirmation at the destructive action, never on the dismiss cross. A native HTML dialog replaces window.confirm with named Keep current bake / Start new bake controls, focus containment and Escape cancellation. The resume card has an explicit new-bake action; confirming it clears the old draft once, so choosing a product needs no second warning. Cross only hides the card. A draft changed during the asynchronous confirmation is protected. Saved-recipe and cloud-resume replacement callers await the same decision.

Validation: production build/i18n/TypeScript passed; all 93 test files passed; 32 targeted French/English WebKit cases passed at 320/375/390/430px, including dismissal, cancellation, explicit restart and cross-tab draft protection. This is Linux WebKit emulation, not a physical iPhone check. Publication/live verification follows this commit.

# Journey consistency — 29 September 2026

User approved the independent five-perspective audit recommendations, publication to main/production, then re-review by the same five agents. Base verified production/main bf4ed5f (PR12). Branch codex/journey-consistency-20260929. Preserve six sections and all recipe calculations.

Section navigation precedes compact bake context consistently. Quantity/style/setup/review/recipe/shopping use the measured BottomActions component, with opaque top safe-area chrome; Organisation remains static. Setup edit controls distinguish Previous step, Back to my choices, origin-specific return and Update recipe and return. Changed recipe inputs are marked stale, persisted across local/cloud resume and gated on Recipe/Shopping/Preparation/Service until existing full generation validation succeeds. First change after generation is no longer accidentally skipped. Topping selection keeps autosaved, origin-aware returns without fake Confirm wording. Physical iPhone Safari/keyboard/VoiceOver remains unverified.

Quantity no longer has a separate preferred-time editor; Setup owns timing and quantity changes preserve it. Recipe has one compact optional Add/Edit toppings control after ingredients; selected pizza coverage remains explicit, bread servings are never divided by loaf count. Shopping has one selection action beside the heading and retains partial coverage; sharing remains outside the fixed action bar. Guided flour buying identity is visible beside Flour, with only rationale collapsed. Custom blend/starter/preferment accounting unchanged. Edit setup & timing replaces ambiguous Edit my preparation; guided mode and instant dry yeast names are clarified.

PR13 initial candidate fa9314ca passed 438 local unit tests and production build. Independent re-review found three issues, corrected before merge: empty existing-pizza topping edits now retain their origin return; invalid clean setup returns invoke full validation and starter user inputs invalidate the snapshot; aggregate preferment/starter flour identities no longer present final-dough blend ratios as totals. Two local restore assignments that erased pending validation were removed. All recipe calculations remain unchanged. Added targeted regressions and a four-width existing-pizza empty-return/reload browser scenario. Integrated corrected CI, publication and final production verification remain pending at this checkpoint; see PR13 checks and final release record. Preview is login-protected; no protection bypass attempted.

# Phone actions and recipe hierarchy — 28 September 2026

User approved implementation, preview verification and production following expert review. Preparation overview now places Start/Resume with an explicit Recipe return after the overview in a measured mobile fixed bar; hidden guides cannot render it. Setup shares the same BottomActions component. Optional toppings move below generated dough ingredients as a compact row, retaining selected quantities, edit and preparation routes. Shopping and existing-base invitations retain their behavior. No calculations or persistence changes.

Mobile fixed actions have 24px breathing room plus the bottom safe area. Viewport cover enables iPhone insets; headers and horizontal page/bar padding account for top and side insets. Independent source review caught the landscape style-bar inset and it was corrected. Physical iPhone Safari toolbar verification remains unavailable. First CI36396449191 passed419 unit tests and396/404 WebKit checks: four outdated invitation headings and four narrow-phone cases exposed a real link after the measured spacer. The late-fillings link now renders inside both guide branches before the bottom spacer; the heading assertion uses the compact invitation. All new Start/Recipe/ingredient-order checks passed. Corrected release validation and publication pending; see PR for final results.

Prior PR11 is verified complete: main 307b730, 419 unit tests and 404/404 macOS WebKit cases passed in CI36384897925; production dpl_CbqKE6bAcKQDqiXsBMz8stMSt2Dk READY on bakerhub.app and www.bakerhub.app. This supersedes the pending status below.

# Bakerhub — continuation handoff

## Production release approval — 28 September 2026

User authorized branch publication and PR11, then explicitly requested production. Preview 1a8ec479 is READY (dpl_GiSkLpBCWEZuLGd84c2NKCqgwNzS). CI36383028979 passed419 unit/component tests, build/i18n, sourdough round trips and400/404 mobile WebKit cases. The four failures are the added last-input hit test in guided climate: screenshots confirm all inputs are intentionally collapsed. Test now opens Advanced settings before checking the final field; strict fixed-bar, clearance and hit assertions remain. Application code is unchanged. Corrected rerun and final merge/domain verification pending. Browser preview access via temporary share URL was rejected by automatic approval review; no alternate access attempted. Physical iPhone verification remains unavailable. This supersedes the earlier publication-block note below.

## Mobile setup actions and menu clarity — 28 September 2026

User approved the recommended refinements after reporting the missing bottom action on the climate step. Branch: codex/mobile-setup-actions-20260928, based on main 7d77455. Keep six destinations and existing toppings/preparation routes. English section labels are Setup & timing, Shopping list, Baking & serving; recipe entries use parallel Pâte/Dough and Garnitures/Toppings (or contextual sandwiches/toasts). Compact card padding preserves 44px targets, navigation remains collapsed by default and closes after selection. Climate has a short bilingual explanation.

All StepPage mobile footers now use a fixed bottom action with safe-area padding and a ResizeObserver-measured spacer, including editing an existing recipe. Keyboard hiding and pending schedule/manual-flour suppression remain intact. Mobile step fade is disabled; desktop sticky containing block is preserved via display:contents. No recipe calculations or storage changes. Independent source review completed. Local 419 unit/component tests and production build (including TypeScript/i18n) passed. Extended mobile checks cover fixed action at top/middle/bottom and expanded menu, reserved clearance and unobscured last fields. Browser/preview results pending. Local WebKit downloaded but required shared libraries are absent and installation fails under environment permissions; Chromium download returned an invalid archive. Automatic approval review rejected GitHub tree creation because implementation approval did not explicitly cover uploading full source/handoff to the public repository. Do not retry remote publication until the user approves. Local changes are prepared on the branch; no PR, preview or production publication occurred. No physical iPhone claim.

## Compact Rubriques — 28 September 2026

User approved the compact two-entry Recipe prototype and production publication. Preserve six destinations. Menu cards are compact icon/label rows; eligible styles expose My dough and Choose/View toppings, sandwiches or toasts inside Recipe. Unsupported styles such as brioche retain a single Recipe card. Preparation remains one destination with its existing Dough/Fillings tabs. The recipe card offers a direct preparation link after selections exist. Menu selection opens the existing catalogue and returns to Recipe; ungenerated dough has a clear Setup action. No fermentation, formula, account or schema changes. Existing-base journeys retain their original recipe meaning while adopting compact cards.

PR #10 merged as aa681481cd66dab08d465c04bb4c6d6a50f5521c after final head b2c4b8b passed 419 unit/component tests and all 404 macOS iPhone-WebKit scenarios at 320/375/390/430px (CI 36365667824; 22.1 minutes mobile). Build, image checks and sourdough round trips passed. The first run had 8 outdated catalogue-heading assertions; corrected to Recipe while retaining return-to-Preparation, progress and quantity checks. Preview verified early selection, quantity recovery, direct fillings preparation, and reload/resume returning to the same dough step. Production deployment triggered as dpl_JDvKRjqUrKAovhGtLgXqSbjyMKyY; final READY/domain verification is recorded in PR #10 comments. Physical iPhone validation remains unavailable.

Preview verification caught a pre-existing recovery-route gap now reachable through early meal selection: missing quantity (step 2) was absent from the compact Organisation steps and its correction fell back to the current planning page. SetupBlockerAction now preserves the explicit blocker step ID; a handler regression covers style/quantity/equipment/planning. Reuses the existing incomplete-recipe CTA rather than adding a duplicate.

## Mat feedback — final validation and publication, 27 September 2026

The user corrected the friend's name to Mat (earlier branch/PR labels say Blake). PR #9 merged as ff06e291cfe17f8cfe8b68990490b86420182ad8 after final head 141221a passed 418 unit/component tests and all 392 macOS iPhone-WebKit scenarios across 320/375/390/430px (CI 36330294041; 16.4 minutes mobile). Build, image checks and sourdough round trips passed. Final preview browser verified consistent traditional-oven summary naming and a single optional toppings edit action preserving 4x260g dough. Bread-only flour target resets on a confirmed family change.

User explicitly requested publishing all changes to the public site. Production deployment for the merge: dpl_6H8dXfQehCVp7mw9JMx6E2P1Bs6n; final READY/domain verification is recorded in PR #9 comments. His iPhone report of missing fixed Continue was on the old public deployment 5e8696f, before publication. The fixed bar applies to the style catalogue at mobile widths. Physical iPhone verification remains unperformed; automated WebKit checks passed. Prepare the French WhatsApp update for Mat; do not send it on the user's behalf.

## Blake feedback — 27 September 2026

Final review follow-up: 417 local unit tests and build pass. Browser verified pizza toppings selection returns to Recipe preserving4x260g, sourdough recipe counts750g total flour including105g levain flour, and autolyse18:28 precedes19:00 mixing in both schedule and guide. Remaining copy cleanup makes traditional oven naming consistent beyond the picker and removes a duplicate toppings edit button. Initial mobile failures were test harness issues (null autosave read before first save, obsolete button labels); fixed with trace evidence. Full final WebKit result and merge/deployment outcome are recorded in PR9 checks/comments; do not infer success from these local results. No physical baking/iPhone validation.

Base: production PR8 merge 5e8696f, identical tree to local 1d04b9e. User approved all recommended feedback changes and explicitly requested more French rye flours with pictures. Working branch codex/blake-feedback-20260927.

From-scratch quantity no longer asks about fillings. Optional compact invitation is on generated Recipe and Shopping; existing-base entry and late preparation shortcuts remain. Mobile style catalogue has its own fixed confirmation with reserved clearance (not all setup actions). Recipe summary exposes Edit my preparation, including existing mode-change access. Masonry oven label is Traditional pizza oven, with construction/fuel distinction retained. Photos, mixer capacity and mode names retained.

Bread quantity accepts total formula flour as the authoritative target, including preferment/levain flour. Snapshot field totalFlourTarget is optional for legacy data. Formula recalculates dough and equipment weight when settings change, including actual enriched ingredients and yeast; fixed-flour mode does not add waste flour. Rye shortcut clears restrictive filters. Added Celnat T130, Foricher T130/T170 with official local package photos, published protein only for Celnat; no invented product W/hydration. Photo/source provenance in flourPhotoProvenance.json. Manufacturer pages checked 27 September 2026; photo reuse licence not independently established.

Wheat sourdough bread (pain_levain, except no-knead) has 2 minutes flour/water combining per batch then at least 30 minutes passive autolyse BEFORE the first canonical mixing/starter time. Multiple batches require separate covered containers prepared before mixing, avoiding overlapping manual work; later batches rest until their turn. Guide, timeline and availability use the earlier start; starter anchor unchanged. Source: https://www.kingarthurbaking.com/blog/2017/09/29/autolyse-sourdough . Rye bread and enriched dough do not inherit this step. Existing multi-batch limitations still apply. No physical baking validation.

PR9 initial commit eb788a6: 416 local and CI unit tests passed, TypeScript/build and CI sourdough round trips passed. Preview dpl_6yao7ziNjSe4yVucw15Qcufq7djW is READY. Browser confirmed 750g brioche flour survives reload, generates exactly750g flour, Edit my preparation exposes mode/quantity, and Seigle lists all3 French products with correct photos. Browser inspection found misleading extra-dough allowance in fixed-flour mode; follow-up hides that field and ignores restored allowance in portions/capacity. Later autolysed batches explicitly skip repeating the rest. Added mobile regression for restored allowance and edit access. Mobile WebKit results and publication remain pending. Local browser installation failed (certificate trust / invalid Chromium archive), no insecure bypass. Production unchanged at this checkpoint.

## Production-audit five priorities — 27 September 2026

User explicitly authorized fixing the five priorities from the independent production audit and publishing to production. Base verified public deployment: a1d88f42997bb7e9287f456d91a7b5c8d4f39cf5 (PR #7). Work branch: codex/production-audit-five-fixes-20260927.

Changes: canonical pointage/division/proof bounds shared by guide and timeline; exact short preheat and cooking anchors; Greek pita divided, relaxed, then rolled; piadina actual rest duration; per-lot folds match the rejected overlap diagnostic. Starter card now uses persisted dated solver events and the winning peak, with explicit feed proportions and mixing time. Invalid plans retain Reset; unsupported overlapping mixer loads offer a real quantity edit with an honest one-load capacity example. Guided flour buying names appear in recipe and shopping; toppings coverage appears before cooking as well as shopping/preparation; domestic pizza guidance no longer refers to nonexistent selected toppings. Small viennois includes actual piece-weight context and earlier checking rather than invented proportional bake times.

Local draft replacement requires explicit consent even after dismissing Resume. Compare-before-write guards prevent stale-tab autosave/pagehide from overwriting newer dough or purchased-base drafts; conflicts offer reload. Cloud/account restoration respects cancellation, and new-bake wording no longer asserts an existing bake is absent from history.

Verification before PR: TypeScript and production build passed. New regression tests cover the audited calculations, starter chronology/ratio, capacity repair, flour/coverage and draft conflicts. Mobile FR/EN tests added at 320/375/390/430 widths; CI execution and deployment verification must be recorded before claiming publication success. Existing unit tests were updated only where they asserted the faulty rounded anchors, last-lot folds, or previous wording. 408 tests passed on the first integrated tree. Manual preview then exposed two gaps: Dismiss cleared the pending-session UI flag and bypassed the replacement prompt; a delayed single starter feed was excluded by its own final-feed pin validation. Both were corrected with reproductions using actual handlers and a fixed-clock Los Angeles starter scenario (27 September 04:57, last fed yesterday20:00, target29 September18:00). Invalid initial starter recommendations stay blocked; Reset must yield an actionable future plan. 410 unit/component tests and TypeScript then passed. A separate cold-starter Reset reproduction exposed a1ms advisory recalculation of an already canonical final feed; fridge-hold plans now retain their exact event timestamp, with a regression test. Preview e30b85b was verified through visible controls: Reset changed the blocked starter plan to a future12:15 feed /19:00 mix, enabled creation, and the recipe card showed the same dated feed/peak/mix. Dismiss→new selection displayed the replacement confirmation; cancelling and reloading retained the prior recipe. Flour buying advice and early toppings coverage were also observed. CI round trips and build passed; full376-case WebKit result is pending. Browser test selectors now target visible flour content, and legacy replacement tests explicitly accept the new confirmation.

Limits: no professional overlapping-batch scheduler; fermentation and cooking remain estimates requiring kitchen trials. Native iPhone, real authenticated account/history, exact mold sizing and true simultaneous interprocess storage races are not validated. Legacy separate progress keys remain unchanged. No user data migration or database schema change.

## Recommendation-first scheduling and compact Organisation — 25 September 2026

User authorized the existing preview only. Organisation progress now shares the section navigation bar; its step menu remains separate from the six-section menu. Scheduling explicitly targets first pizza/bread oven entry (pan-cooked breads use cooking start), retaining the canonical saved oven anchor rather than adding a serving-time offset. Target controls stay above alternative-time presets.

Key actions default to compact rows with compatible-window text. Modify opens a horizontal time strip and exact date/time input. Adjacent validated quarter-hour choices form green bands; isolated valid times remain points. Slot results are keyed to current constraints and cancelled on replacement. Apply/Cancel remain distinct; persistent “Revenir aux horaires recommandés” recomputes using current availability. Candidate-derived intervention details expose dependent folds/transitions and a changed mixing time before Apply.

Commercial preferment changes may move automatic mixing using the supported fixed-bake search, while explicit mixing choices stay pinned. Shared fold offsets come directly from the existing generic BakeGuide prescriptions and are now checked as availability point events. Passive initial bulk retains its existing modeled duration across blocks; canonical actions determine conflicts. No biological coefficients changed.

Verification at this checkpoint: TypeScript and local production build passed; 309 unit/component tests passed after core fixes. Adapted mobile matrix has 204 authored cases; runtime execution still pending. Local WebKit cannot launch (missing system libraries; dependency install unavailable). Do not report the new browser checks as passed until CI evidence is recorded. Production unchanged.

Remaining limits: conditional bread folds depend on dough and have no invented timestamps; some handling durations remain point checks. Fermentation is estimated, search bounded, and completed versus expired work remains the prior documented distinction gap. Optional “Ce que vérifie le planning” discloses these model boundaries.


## Shared scheduling feedback and persistent Reset — 25 September 2026

The user's screenshot sequence is reproduced on the existing preview: after confirming a poolish preparation, a custom blocker creates a warning; moving preparation to a valid draft enables confirmation but leaves the committed-plan warning visible. Reset was visible immediately after Apply but disappeared after reload/resume while times persisted. Exact screenshot recipe/temperatures were not provided; controlled Asia/Singapore regression fixes25 September08:49 and26 September19:30 bake with explicit22°C/5°C/spiral assumptions.

Commercial blocker changes and Reset now use the same full-candidate validation and bounded fixed-bake search as editing, preserving chosen storage and explicit manual pins. Sourdough uses read-only joint solver probes, complete action validation and exact displayed-event checks. Current and draft feedback share validation; stale global preferment warning removed. Saved timingOverrides distinguish automatic times from manual choices, survive local/cloud resume, and clear on Reset/rebake. Reset retains current blockers and other recipe inputs; Cancel discards only the draft. Custom block removal now identifies the actual block rather than using a filtered index.

No biological coefficients changed. Green means compatibility with the existing estimated model. Preferment/starter handling durations remain point events where unmodeled; completed versus missed past preparation is not explicitly represented, so elapsed preparation is conservatively preserved. Search exhaustion is not proof of biological impossibility. Read docs/SCHEDULING-INDEPENDENT-REVIEW-20260925.md.

First preview b2239d8 is READY as dpl_8zDxe1vtToEjah745WdZUTh75k7P. CI36089442827 passed all300 unit tests, build and180/180 macOS iPhone-WebKit cases (9.6min), including all36 new scheduling cases. Parent CUA verified stale warning clears on valid draft, Apply and reload preserve Reset, night blocker preserves explicit preferment, Reset recomputes Fri19:30poolish/Sat07:00mix with Sat19:30bake fixed and current work/night/custom blocks intact. Independent interaction reviewer inspected the coherent settled desktop timeline; physical iPhone not reproduced.

Final corrective patch extends canonical validity to visible disabled Continue and recipe generation in both modes, re-seeds Reset from the current model preference even if the manual schedule remains valid, and suppresses old duplicate warning panels. New/updated gate assertions pass; final CI rerun pending. No production change.

Local verification before publication:300 unit/component tests pass, TypeScript and production build pass. Nine added browser scenarios cover36 width cases, bringing the authored mobile matrix to180; their execution/preview verification is pending. Local WebKit could not launch because its system libraries are absent and dependency installation is restricted; do not label authored tests as passed. Preview only; production untouched.


## Conditional batches and stable setup navigation — 25 September 2026

User approved hiding routine batch questions and requested top-of-page navigation plus investigation of flour requiring two taps. Batch controls now appear above existing mixer-specific capacity estimates or with an explicit manual override; smaller quantities offer a discreet split action. Hand/no-knead use lots/batches wording. Existing recipe calculation and thresholds remain unchanged.

Visible-page identity now resets scroll after React commit and two animation frames, covering same-route setup steps, mode, oven/mixer, quantity and destinations. History restoration is manual; ordinary value/detail changes do not reset reading. Focus restoration in setup overview and flour details uses preventScroll. Removed the flour selection smooth-scroll animation and made manual-entry scrolling instant.

Live pre-change desktop verification: opening Flour, selecting Caputo Nuvola and Change flour each worked with one click. Exact physical-iPhone two-tap symptom is not reproduced or claimed fixed. Added WebKit regressions for conditional stand/spiral batches, manual override/reset, single-tap equipment/flour/search/Continue and unobscured headings at the configured mobile widths. TSX transpilation and test syntax checks passed locally; full build/mobile CI and preview verification pending at publication. No production change.

Final verification: application 4ff9df2b0955d240022f65764c32f166771f6a91 deployed READY as dpl_EPK8DqHxzWbmKfTy8xKo4RWfhRsw. Live browser verified 1040g spiral hides count, split/reset, 2080g stand suggests 2 while spiral remains 1, flour search single-click selection and Continue, yeast/equipment choices, and new headings at scrollY=0. Initial CI36079636525 passed140/144 mobile cases; four new cases stopped at a test selector that also matched hidden flour-dialog headings. Test-only fix3d05539419ce476e8ba222aa2166d7d654cb4111 scopes the heading by accessible name. CI36080259576 passed282 unit tests, build/i18n and144/144 iPhone-WebKit cases across320/375/390/430px, including the corrected flour single-tap checks. No physical iPhone verification or claim that the exact reported two-tap symptom was reproduced.

## Setup naming and selection consistency — 25 September 2026

User approved Organisation for the complete setup (equipment, dough, timing), preserving six destinations and Recipe for the generated result. Removed redundant Votre recette above the step counter. Mode entry uses Comment définir votre recette ? with Me laisser guider / Personnaliser ma recette. Garnish invitation has one top action with optional marker, no repeated bottom action. Setting choices remain selected until Continue in both modes; removed commercial-yeast auto advance and the legacy custom-mode delayed return to Plan. Navigation scroll resets after mounting to avoid sticky-title clipping. Votre équipement remains singular. TypeScript passed; preview/runtime verification pending.


## Inline key timing controls — 24 September 2026

User approved the isolated inline interaction prototype and authorized preview deployment, explicitly including sourdough. Setup now shows vertical controls beside each key action, on explicitly labeled per-action axes; fixed bake time remains above. Detailed dough agenda stays in preparation. Commercial mixing keeps preferment coupled and preferment-only edits preserve mixing; both use the existing full-plan validator. Green slot previews use the same validation as confirmation. Reset appears only after a timing change; exact date/time entry, cancel and atomic confirmation remain available.

Sourdough uses read-only probes of the existing joint starter solver, with cloned pin refs and captured effects. Mixing recomputes upcoming feeds/cold actions; dragging a feed keeps mixing pinned. Historical feeds/observed peak are immutable. Known-peak edits check its usability window; multi-feed/cold plans use the engine's candidate maturity score, not a room-temperature peak formula. Upcoming revival and fridge actions remain visible. Invalid candidates cannot commit. Applying persists starter events and dependent times atomically with mixing/bake times. Restored events stay authoritative until an explicit edit. Existing conflict guidance retained beside mixing.

TypeScript and production build passed; 282 unit/component tests include real-solver probes for known peak, RT feeds and week-old refrigerated revival, with no parent writes during probing. Application 35ff1ee deployed READY as dpl_9K3G7VxPSWPhhWZbrC52vtkaMA9J. Browser verified commercial coupled/independent controls and fixed bake. Levain runtime exposed a hidden parent write in deriveStarterPeakTime during read-only probes (React update loop); removed helper side effects and captured peak publication for explicit commit. Regression probes now include the peak callback and optimized-ratio scans. Hide controls until starter inputs exist; reset icon is decorative for accessibility. Correction cb1550c12ed34e636b2e9f83de7b7c3d2815bd37 deployed READY as dpl_GEj3sysrjHZfc3VqcowPKyxwha3s. Browser confirmed night-aware levain 07:00 to 07:15 with fixed 19:30 bake and explicit confirmation, without update loop. Feed pins now exclude alternative peak-2 families that ignore the requested feed; restored levain uses probe readiness rather than a missing-result generic warning. Latest application d6e2046a3f3b16d967a5e32de4546218c0d5765f deployed READY as dpl_4KeNSxA9RTRFoH8wW86PBiNPCDtt. Browser verified a restored levain plan, independent feed 22:07 to 22:22 while mix stays07:15 and bake19:30, and successful confirmation. Additional read-only pain_levain probes passed for RT and week-old fridge starters. Final interaction fix holds the feed slider axis stationary while dragging; mobile regression asserts unchanged bounds. CI36017066484 was superseded, with levain cases passing through320/375/390px; CI36018060075 and final-axis CI36019755703 each passed135/136 mobile cases, including all levain and axis tests. Each caught an unhandled optional PizzaParty preload rejection during reload (different width/mode); preload now catches failure, while the actual screen loader retains error handling. Axis commit79beb384 deployed READY as dpl_HcPWqGZKZvpAjFPk5MMbQxgYDXPG; deployed browser verified stationary feed bounds22:22→22:37, unchanged mix07:15/bake19:30, Cancel and hidden Reset. Final preload correction verification pending; first CI36014847222 had 116 passes and 16 failures (levain preview loop plus stale garnish/reset accessible-label expectations), addressed. Preview only.

## Shared heading hierarchy — 24 September 2026

Aligned style/quantity, all guided setup steps including equipment, mode choice and pizza/bread topping catalogue page titles to 28px display type, 700 weight, 1.15 line height. Section headings use 18px UI type; optional garnish card heading remains 16px. Fixes unstyled batch headings inherited as body text and independent 26/30px title styles. No navigation renaming in this change.

## Garnish action label — 24 September 2026

User confirmed the single clickable photo card: Choisir mes garnitures →, becoming Modifier ma sélection · N → after selection. Compact heading now reads Garnitures · facultatif on one line; no additional button. Prior navigation CI36007489094 completed successfully.

## Garnish navigation simplification — 24 September 2026

One optional illustrated garnish entry replaces duplicate controls. Quantity footer uses Précédent and Définir ma recette; catalogue retains selection review and Back. Existing-base review leads to Préparer les garnitures with Voir les courses secondary; scratch leads to recipe setup; late edits retain explicit return destinations. Review-sheet edit-selection is a discreet action. Existing bread retains Back even with no selection; header/footer return to the same chooser and preserve choices. UI/UX agent reviewed the revised diff and found no material blockers. TypeScript, 278 unit tests and production build pass. Application commit 0784dec40ea4d7448860537f11eec17e40ba0b9a deployed READY as dpl_3kQLKnmAM9wQiUVbvZ3QmEMGuyWG. Deployed browser verified the single garnish entry, review sheet actions, retained 4 × 280g and one topping after Back, and recipe CTA opening equipment setup. Visual layout inspected. Mobile CI36006955891 still running at this checkpoint. Scoped catalogue Back tests to the footer because pagination also has Précédent. Preview only.


## Pizza style versus toppings — 24 September 2026

User approved concise heading clarification: style entry and both setup modes use “Quel style de pizza ?” / “Which pizza style?”. Topping catalogue heading uses “Quelles garnitures ?” / “Which toppings?”. No explanatory paragraph added. Existing photos retained; matching toppings across style photographs is a future image update, not part of this copy change. Preview only.

## Spiral ice default and atomic schedule saving — 24 September 2026

User explicitly requested direct ice as the spiral-mixer default, with a small compatibility reminder. Selecting a different mixer now defaults spiral to direct and other mixers to premelt. Reselecting the same mixer preserves the chosen method. Profile prefills and legacy recipes use the same default; existing saved water-method choices remain unchanged. Direct ice uses the existing thermal calculation and recipe/equipment restrictions. Removed the blocking compatibility checkbox without falsely marking a machine as user-confirmed. Setup, recipe and guide retain “Vérifiez que votre pétrin accepte la glace.” where relevant. Ooni explicitly describes ice substitution for Halo Pro (https://ooni.com/blogs/recipes/ooni-100-biga-dough-using-halo-pro); this is not evidence that most spiral models permit it.

CI35976396579 completed128/132 mobile checks: keyboard direction now passes, but the four paired cases caught the immediate save using the previous preferment offset while React state updated asynchronously. Apply/Undo now pass the chosen offset in the same save payload as mixing/bake times. Application49f01902903cebd7e8833dc5ae422c7760241519 and test-label correction df7f22f2039dcc4a4afbaa8681570bed3fc4298d are published. Preview dpl_2oMYgPvtjYEdnt7Rp3fG8hQVjM8S is READY. TypeScript,278 unit/component tests and production build pass. Deployed browser verified spiral selection defaults to direct ice, manual premelt choice remains after Back and reselecting the same mixer, and the short reminder is visible. CI35982499328 completed SUCCESS: all132 macOS iPhone-WebKit tests pass across320/375/390/430px, including both spiral-default paths, manual override preservation, paired-anchor editing, immediate atomic persistence and undo. This is browser/emulator verification, not physical-iPhone or baking acceptance. Production unchanged.

## Coupled scheduling controls — 24 September 2026

First paired-control deployment 8e77bd68d999beafbc837dfa29d118aa5802a336 is READY (dpl_CzSg84Gtsig3yjzNz7t14ZXeikBJ). Browser verified mixing 11:30 → 11:15 shifts poolish 22:45 → 22:30 and cold-in 13:15 → 13:00, while fixed baking remains19:30. Then moving poolish back to22:45 preserves mixing11:15 before applying;23:00 is rejected specifically by the23:00–07:00 night block. CI35975337237 passes128 tests, including all new quantity/equipment tests. Four paired-control cases exposed Safari interpreting ArrowDown opposite to Chrome on native vertical ranges; key handling now explicitly maps Down to15minutes later and Up to15minutes earlier. Final rerun pending. Automatic approval review rejected committing prototype screenshots to GitHub as an unapproved image disclosure; captures remain outside the repository, and no alternate upload was attempted.

User reported misleading green validity and stale later actions during a mixing drag. Code inspection confirmed the green background only showed free calendar time; early preferment failures returned no candidate schedule, leaving downstream rows unchanged. The horizontal reference keeps preferment offset when mixing moves and changes the offset independently when preferment moves.

Commercial plans now show two compact vertical controls together (one for direct dough) on a shared linear axis. Green slots use the same full builder/method/availability checks as Apply; grey is incompatible, hatching marks unavailability. Mixing shifts preferment with it; if that lands on an unavailable/past preparation, search the existing maturation window for the closest viable preferment. Preferment-only edits keep mixing pinned and report the maturation conflict instead of silently moving it. Every buildable candidate previews later dough actions even if a preferment constraint rejects it. Both handles may be adjusted before one Apply/Cancel; fixed bake remains fixed. Complex starter plans retain the prior editor and restrictions. No new biological calibration or implicit RT/fridge switch.

Quantity/navigation application f0844f202548f9229e57f3d826915554554bd6ad deployed READY as dpl_6FotRDEbyXPkWNjkggjrTLBUMfuk. Browser confirmed direct 280g entry, oven then mixing and climate Back preserving selected stand mixer. CI35974008764 passed 121 cases; 7 new quantity/equipment cases read debounced storage before its write. Tests now wait for the exact persisted value. No claim that this first mobile run fully passed. New scheduling regression covers linked handles, independent preferment, downstream preview, Apply and undo. Local278 tests and build passed before publication; new mobile results pending. Spiral-ice default remains unchanged pending the conditional-default design decision; selecting a spiral alone does not imply compatible model.

## Lighter quantities and consistent step navigation — 24 September 2026

User approved simplifying quantity entry, equipment and navigation on the prototype. Removed the repeated total-mass card; the recipe retains totals. Round-pizza mass is directly editable with a suggested-weight reset; diameter/crust changes preserve an explicit override. Fillings invitation now has a short heading and pictures. Routine forward buttons say Continuer / Continue; return-to-recipe and generated-output actions retain explicit destinations.

Four then Pétrissage are sequential choices in the equipment section, with preserved choices and a Change oven shortcut. Shared setup footers pair Précédent / Back with the primary action; header Back follows the same path. Back from climate returns to mixing, then oven, then mode selection. The footer is hidden during pending schedule edits and manual flour entry. Equipment swiping cannot skip the mixing choice.

Local TypeScript, 276 tests, production build/i18n and diff checks pass. Added mobile regressions for manual weight, recommendation reset, sequential equipment and Back preservation in Simple/Custom. Deployment and mobile CI results pending at this checkpoint. No scheduling-engine or production changes. On the question of spiral ice defaults, recommendation is conditional on cooling demand and confirmed mixer compatibility; this revision does not silently change the existing water method.

## Maturity windows and vertical schedule editor — 24 September 2026

User approved a direct branch prototype. The previous editor incorrectly froze the preferment recommendation as a required duration. Commercial edits now preserve the other anchor when inside the existing method's recommended window, otherwise search quarter-hour offsets and revalidate the full schedule. The window uses the existing getPrefOptH/prefZoneConstants temperature/storage model; no new fermentation calibration. Current storage mode is retained and explicitly shown. Fixed baking time is preserved; later baking remains a separate explicit proposal. Complex starter plans retain their existing restrictions.

Selected actions reveal a linear vertical time slider, shaded unavailability, exact date/time fallback, Apply/Cancel and undo. The surrounding agenda remains compact and is not itself a draggable time scale. Only the handle consumes touch scrolling. The slider spans candidate times, not a guarantee that every point satisfies all downstream constraints; the actual builder validates each edit. Planning copy becomes “Planifier la préparation” and “Mon planning”.

Final app commit `ce1e4ebac1f1e695df24c30706d46973f7015a3c` (local `bc83f7d`, identical tree `40d77fda01653f86bb056cb7ece15b902122a0fa`) is deployed READY as preview `dpl_D1WAYmSbuFpCZB2Uc8HfMtyQn2dt`. CI [35968545932](https://github.com/RomaricErnst/baker-hub/actions/runs/35968545932) passed 276 unit/domain/component tests, build/i18n and all 120 macOS iPhone-WebKit tests across 320/375/390/430px (7.9 minutes). Local TypeScript passed.

Regression includes poolish 15:00 → mixing 07:00 → bake 18:00 with 23:00–07:00 blocked, preserving morning mixing with 16h maturation in the cold-window test; cold-out availability, earlier-bake dependencies, slider keyboard interaction, Apply/Undo and persistence. Live browser also verified a fresh custom Nuvola/instant/poolish pizza at 22°C with fridge 5°C: moving poolish to 24 Sep 15:00 proposed 25 Sep 07:00 mixing, 16h cold maturation and unchanged 19:30 bake with night blocked. Apply, reload, Resume and opening Plan preserved all three times. Screenshot: `docs/vertical-schedule-preview-20260924.jpg`. Exact inputs are collapsed under “Saisir une heure précise”; directly dragging the selected native slider uses a regular scale. This is browser/emulator verification, not physical iPhone or baking acceptance. Production unchanged.

Observed pre-existing navigation limits during this check: Resume opened the first setup step (the persisted Plan remained accessible in the step overview); a family-change browser confirmation stalled one automation tab, so verification continued in a fresh tab. No claim these separate navigation behaviors were fixed by the scheduling work.

## Approved incised b icon — 24 September 2026

User selected concept 3 and authorized preview publication. Added a flat cocoa/ivory SVG master and actual 32/180/192/512px PNG exports, plus 16/32/48px favicon ICO. Incision belongs to the standalone icon; the bakerhub. header wordmark is unchanged. Versioned filenames replace the dough-photo references in metadata and manifest; manifest MIME types and dimensions now match the assets. Existing installed home-screen shortcuts may retain cached artwork. Regenerate PNGs with scripts/build-brand-icons.cjs. Visual check at 512 and 32px: legible b and open counter; incision subtle at favicon size. Preview only.

## Lighter bread catalogue copy — 24 September 2026

Removed the introductory optional-fillings sentence in French and English, without replacement. Bread/meal photos and their idea captions provide the hint; the existing “Continuer sans garnitures” action remains on quantity setup. No navigation or scheduling behaviour changed. Prior entry revision iPhone CI 35953246661 is now confirmed SUCCESS. This copy-only revision is preview-only.

## Existing-base entry and image consistency — 24 September 2026

User approved revising the entry without adding a step for from-scratch users. Pizza / Bread still goes straight to style and quantity. The existing-base shortcut is now on each family's style screen, not the landing page. Bread entry offers baked bread / dough inline, bread-only photos and explicit selection. Opening the shortcut never silently restores a prior bagel; a separate named Resume action restores it. Active preparation URLs carry `active=1`, so reload preserves the current preparation and section. Empty entry screens do not overwrite the saved draft. New preparation resets selections; changing bread inside an active preparation preserves per-bread selections and dough state. Six-section navigation appears only after selecting a base.

Baked bread skips redundant origin/state fields in Ma fournée; state correction remains in Organisation. The filling heading asks what to prepare with the bread. Bread and meal images in the from-scratch catalogue now both fill identical frames using cover, without stretching.

Verification: TypeScript, 270 unit tests and production build/i18n passed. Published app `15263fa09e4a2f31f8e6cc9ca068de74e87fd969`; Vercel preview `dpl_9EvrQ1CMqWccjBAS7YUxkquXAHY1` READY. Direct deployed browser checks confirmed Pizza/Bread open straight to styles, matching bread/meal frame dimensions and cover treatment, bread-only entry with no preselected bagel, explicit Resume preserving a filling quantity through reload, and a new baguette starting empty without origin/state fields. Existing pizza dough shortcut reaches toppings and retained dough-handling controls. Added a mobile regression for explicit resume, new bread selection and reload; updated raw-bagel entry test. CI 35953246661 passed unit tests, image checks and build; iPhone suite was still running at this checkpoint. Previous revision CI run 35949978019 is confirmed SUCCESS. Preview only; production remains untouched.

## Scheduling dependencies and existing bases — 24 September 2026

Continue on `codex/navigation-polish-20260923`; baseline reviewed was `ffbccc259ff88ebe01061cafe2a480b078aef771`. User authorized discarding only the agent's test bake, implementation and preview verification. No production deployment.

- Schedule time labels now open the editor directly. Separate date/time controls, ±15/30 minutes, one Apply/Cancel pair and one-step undo replace nested edit modes. Cross-day comparisons include dates; repeated compressed-interval and unsaved-proposal copy is removed.
- `scheduleEdit.ts` uses the production builder. Moving commercial preferment retains the currently selected maturation duration/storage protocol and moves mixing/dependent actions. The bake/serving target stays fixed. Invalid plans explain the timing shortfall or availability conflict; a later bake is a separate proposal requiring explicit Apply. No biological constants or maturity curves were invented. Complex multi-feed starter edits still require dedicated replanning.
- Accepted edits are written immediately to the local session. Restore guards now also protect pre-recipe schedules, and changing the baking time no longer remounts the scheduler and erases undo/accepted edits.
- Style Back returns directly to the opening choices without clearing the selected family/style/quantities. Re-entering the same family preserves work; changing families warns when selections would be reset. Browser history stores navigation, not duplicated recipe state.
- Existing-base journeys use Header/BakeNavigator and all six optional destinations, keeping their separate local draft. Distinguish existing dough from baked bread, purchased from homemade, and dough progress. Raw bread/bagels require baking/cooling confirmation before assembly; bagel poaching is explicit. Unknown dough fermentation is not guessed: original recipe/package instructions are retained as optional notes. Existing snapshots migrate and keep per-base fillings/progress. Bread slicing/toasting is deferred until after raw bread has been baked.
- Generic filling prep names only selected vegetables; bagel toast copy no longer mentions unselected salmon/cream cheese. Singular portions corrected.

Verification at implementation checkpoint: 270 unit/component/domain tests passed, TypeScript passed, production build/i18n passed. iPhone WebKit workflow now includes this branch; updated tests cover new controls, preferment propagation/reload before recipe generation, raw bagel gating and browser Back. Deployment/mobile runtime outcomes must be recorded after the preview checks; this checkpoint is not a claim of live verification. No physical baking or authenticated cloud-saving acceptance.

Publication authorization: Romaric explicitly approved “Go ahead and push to prototype” on 24 September, resolving the prior approval blocker. Local implementation commits: `cc1b19c`, `9f6a60e`. The command-line transport lacks GitHub authentication; use the connected GitHub app to publish the identical code snapshot as a fast-forward from `ffbccc259ff88ebe01061cafe2a480b078aef771`. Preview only; no production promotion. Record actual deployment and CI outcomes after publication.

Published application: `5a732d5025d0dc74bbb9ae57d2b30d5c986d1c87`, whose tree exactly matches the tested local snapshot. Vercel `dpl_CroZDHDEicYMW21C86TRkiwg5PB3` is READY (preview, Next.js, build 46.7 seconds). Stable URL remains https://baker-hub-git-codex-navigation-po-c489c6-thebaker-hubs-projects.vercel.app/fr . Direct deployed checks confirmed the six-section existing-base navigation and a fresh bagel mixing edit 04:30→04:45, fixed bake 11:30, dependent rest adjustment, Apply/Undo availability and exact 04:45 persistence after reload before recipe generation. This does not establish every preferment or mobile journey. CI run https://github.com/RomaricErnst/baker-hub/actions/runs/35949978019 passed unit tests, image validation and build; iPhone interaction suite was still running at this checkpoint. Check its final result before claiming mobile acceptance. No production changes.

## Bread framing and pain de mie recipes — 23 September 2026

Captions now sit below the 126px image frame; bread-only cards use a compact centered photo. New generated rye tartine uses a dark rye base. Pain de mie now illustrates a proper club sandwich and has its own club/croque family with slice counts and recipe-specific bread weights. Bread-dependent steps, including croque oven cooking, occur at serving after baked bread is ready. Existing saved pain-de-mie tartine selections are preserved until explicitly replaced. Purchased pain de mie is also available in the existing-base entry. Image prompts, saved asset paths and recipe sources: `docs/BREAD-IMAGE-FRAMING-20260923.md`. Full automated suite:265 passed. Final browser/build/deployment results are in the task.

## Mobile imagery correction — 23 September 2026

The user reported landing mosaic images covering copy on physical iPhone, and unreadably small/repeated meal examples. Landing photos now live in a fixed-height clipped grid with positioned image wrappers, separate from text. Bread catalogue cards use a shallow 126px bread/meal pair above the title, captioned as bread and optional meal idea; plain breads keep one image. All five sliced breads now illustrate distinct existing tartine recipes. One card still selects one bread; group jumps remain. Independent Chrome review at 320/390/1280 and parent Chrome/WebKit at 320/390 found readable examples and no image overlap or horizontal overflow. Build/i18n/TypeScript and catalogue asset mapping passed. All 28 focused mobile WebKit cases passed across 320/375/390/430px (24 initial passes plus four new geometry tests passing after correcting the expected laffa quantity label). Same preview branch and link as below.

## Planning, bread discovery and cooking — 23 September 2026

Continue on `codex/navigation-polish-20260923` in `/Users/romaricernst/Documents/Codex/baker-navigation-polish`. Same preview: https://baker-hub-git-codex-navigation-po-c489c6-thebaker-hubs-projects.vercel.app/fr . User authorized implementation, independent UX review, testing and preview push.

The unified dated agenda replaces competing planning views, with optional time edits, actual consequence previews, Keep/Cancel, invalid-edit blocking and availability above/in the timeline. Positive feedback follows edits only. Long waits are explicitly compressed. Simple and Custom use the same interaction. An independent reviewer preferred this over the old split views and fixed-scale mockup, then verified fixes for unsaved-draft navigation, preheat duration and separated conflicts.

Bread cards retain dominant bread photos plus small meal examples, clearer wrap names and a preserving Pizza/Pain chooser at the bottom. Simple temperature setup is compact; water preparation remains practical at the preparation stage. Recipe offers Courses as primary and Préparation as secondary with matching section icons.

Cooking is a forward sequence rather than competing guide/queue tabs: preheat → visible oven-specific instructions → pizza queue, or bread bake → cooling → serving/assembly. Cooking has local counters, while saved progress identifiers remain stable. Contextual Next is primary; no dead final Next. See `docs/PLANNING-AND-COOKING-20260923.md` for implementation and timing limits.

Build, i18n, TypeScript and all 259 unit/component/domain tests passed. Independent browser checks passed at 320/390px and desktop; final WebKit results are recorded in the linked implementation report. Complex multiple-feed starter edits still require dedicated replanning. Ready-time estimates are limited to supported protocols and clearly labelled endpoints, not arbitrary full dinner deadlines. No physical baking or authenticated cloud-saving acceptance is claimed.

## Latest entry and Simple-mode iteration — 23 September 2026

Continue on `codex/navigation-polish-20260923` in `/Users/romaricernst/Documents/Codex/baker-navigation-polish`. The user authorized testing and pushing all improvements to this preview branch. Two independent agents tested three working landing variants and both chose B: dominant pizza/loaf photography plus two supporting examples, still only two primary actions. All temporary A/B/C switches were removed. Four visible bread groups have optional in-page jump links; a style selection goes directly to quantity. Brioche remains a bread-only journey.

`/[locale]/with-my-base` now supports purchased pizza dough, existing bread and wraps without dough setup. It reuses catalogues and stores its own local draft/ticks separately. Pizza baking uses package instructions; bread goes directly to filling preparation and assembly. Individual-bread selection reviews can match planned bread count to sandwich count in one explicit tap.

Simple preserves supported sourdough, recommends missing household equipment, emphasizes hand/KitchenAid mixing, and keeps advanced kitchen/water details optional. Starter equal-weight hydration is confirmed explicitly. Ready-now and uncertain paths retain the validated planning engine; a discovered known-peak fallback contradiction now blocks incompatible later mixing rather than inventing a new peak or feed. The guard covers editing a previously generated bake, switching to uncertain readiness, and reloading the saved blocked draft. Valid nearby mixing was verified through recipe generation at 22°C.

Raw-chicken pita is a separate recipe with 400 g raw chicken for four portions, preserving cooked-chicken recipes. The avocado/poached-egg/feta/optional-pomegranate update and other opt-in garnishes from the previous commit remain included. See `docs/SIMPLE-AND-ENTRY-UX-20260923.md` and `docs/CHICKEN-PITA-20260923.md`.

Verification so far: production build/i18n/TypeScript passed; 249 automated unit/component/domain checks passed; all 89 recipe images decoded. Independent Chrome checks at 320/390 and desktop widths covered landing comparison, grouped bread, pita quantity reconciliation, bread-only brioche, purchased pizza through served/reload, and valid/invalid/uncertain sourdough. Parent checks covered optional tartine shopping/reload/preparation/assembly, raw chicken shopping/preparation, wrap discovery and base-switch preservation. All 76 mobile WebKit cases passed at 320/375/390/430px, including new existing-base persistence/isolation tests. Deployment results are supplied with the task preview link.

Warm-case limitation: two 30°C active-starter next-morning schedules correctly blocked; a positive 30°C case was not established. No claim of arbitrary hot-kitchen timing feasibility.

Limits: no physical kitchen trial, no new task-preset sharing across devices, and no authenticated cloud-saving acceptance in this iteration. Preview browser checks are local production-equivalent builds; deployment readiness is separately verified using Vercel metadata.


## Recipe update and next UX target — 23 September 2026

Avocado tartine now uses poached egg, feta, salt/pepper and opt-in pomegranate, with regenerated photography. Six recipes have selective optional finishing touches backed by existing ingredient overrides. See `docs/TARTINE-AND-OPTIONAL-GARNISHES-20260923.md` for defaults, image prompt and verification.

New product direction from the user: Bakerhub remains a baking companion, but should accommodate purchased pizza dough and existing bread/wraps without forcing dough setup. The landing-page entry is being explored in conversation. Simple mode's target user is a competent home cook with no baking experience, sent a chicken-pita task for tonight: minimal decisions, recommended defaults, hand/KitchenAid methods, actionable instructions. Custom is for expert control. The helper scenario requires a separate UX audit; do not claim the new beginner journey is already implemented by the recipe change.

## Latest prototype revision — 23 September 2026

For the navigation refinement, continue on `codex/navigation-polish-20260923`, created from `5a16793` on `codex/navigation-six-sections-20260922`. This entry supersedes the older active-branch instruction below for this task. Local checkout: `/Users/romaricernst/Documents/Codex/baker-navigation-polish`.

The user requested UI/UX specialist advice before proceeding and then explicitly approved revision. Two independent specialist reviews prioritized a coherent forward journey over cosmetic changes. The implemented path is quantity → optional illustrated pizza/sandwich/tartine discovery → organisation → recipe → shopping → dough preparation → selected garnitures → baking/cooling → assembly or pizza cooking queue. Direct navigation remains available; completion ticks are not gates. The section map stays collapsed initially, is sticky while scrolling, and now names its six destinations clearly. See `docs/NAVIGATION-UX-20260923.md`.

Verification: production build/i18n/TypeScript and 233 unit tests passed. Mobile WebKit: 60/68 passed initially; eight failures came from the renamed editing-link assertion and a test reading a debounced saved draft too early. Corrected those assertions (including waiting for the actual saved value), then all eight affected tests passed at 320/375/390/430px. All 68 cases are therefore covered by the passing runs. Complete pizza and bread forward journeys preserve checked preparation work. A specialist accepted revised 390px screenshots/source; the parent also inspected rendered quantity/card/menu screens. Physical Safari toolbar/keyboard and authenticated cloud saving remain unverified.

Keep original six-section and migration branches, plus main/production, for the user's later comparison. This branch is preview-only. Publication details are supplied by the deployment/PR attached to this task.

Updated 22 September 2026. Read this first. It supersedes the September 13 handoff and earlier acceptance summaries; older reports remain historical evidence, not current status.

## Resume the correct work

- Repository: `RomaricErnst/baker-hub` on GitHub.
- Active branch: `codex/prototype-migration-20260920`. Continue from this branch, not main or the old release-candidate branch.
- Latest application commit at this handoff: `c6193fb` (bread-first tartines, consistent navigation, narrow footer repair and visible correction actions when setup is blocked). Test-only correction `dfceeecd` passed final CI. Handoff/documentation commits may follow without changing application behaviour.
- Historical Mac checkout: `/Users/romaricernst/Documents/Codex/2026-09-11/create-an-image-of/work/baker-hub-migration`. Current checkout is `/workspace/scratch/81bba1c35e5b/baker-hub`; this temporary workspace is not a portable backup. GitHub branch is authoritative.
- Stable test URL: https://baker-hub-git-codex-prototype-mig-b4b24a-thebaker-hubs-projects.vercel.app/fr
- Latest immutable preview build (READY; mobile UI verified separately in CI): https://baker-oqisck8wk-thebaker-hubs-projects.vercel.app/fr
- Deployment: `dpl_G3T5GmRHSDQ7vuUAdeNv1onhiUZv`, READY, preview target only. New pushes can supersede it.
- Temporary Vercel share tokens expire; obtain fresh access if the preview requests login. Do not store tokens or credentials in this document.
- Vercel project `prj_qDz6tdakJGeFFtVApo9mpAU7rNQq`; team `team_WioBBEisA4hox7JpPyBX0Vtr`. Branch pushes auto-deploy previews.

The next task is to continue Romaric's mobile feedback and polish this branch. Actionable mixing-window feedback is implemented; biological maturity calibration remains separate. Do not represent the whole product as universally verified: limits below remain.

## Product and working agreement

Romaric wants the best baking companion: intuitive mobile journeys, useful features, accurate pizza/bread calculations, particular care for hot climates. Every label/help sentence should help a decision or action. Avoid redundant explanations, scientific lectures and unsupported precision.

The final prototype was the baseline. Preserve its accepted design except agreed improvements below. Earlier migrations missed many details, so inspect real screens and rerun affected journeys after fixes; a build or passing test count alone is not acceptance. User has authorized branch edits, preview deployment and specialist-agent reviews. Do not repeatedly request approval for these. Coordinate bounded agent ownership, integrate their work, and verify it yourself. Do not claim an agent is working unless it is. Explain outcomes concisely.

Current prototype reference is archived at `docs/continuation-reference/option-a-journey-20260920.html`. This is source/reference, not a self-contained deployed app: relative assets may require the original project. Original local URL was `http://127.0.0.1:8765/outputs/option-a-journey.html?revision=20260920-catalogue-complete`; query strings were cache revisions, not separate source versions. Later user-approved website refinements supersede that prototype where documented.

## Accepted changes to preserve

### Setup and navigation
- Simple and Personnalisé are both guided. Mode screen: “À votre façon”; Simple has recommended dough settings; Personnalisé explicitly names flour, yeast/starter and preferment. No repeated eyebrow/long question.
- Whole-subject opening pizza/bread photos; rustic wooden boards for bread. Compact style cards; consistent oven/mixer illustrations; small yeast/preferment photos.
- Flat oven choices include tabletop pizza oven and masonry oven. Oven/mixing use explicit subchoices, not legacy nested forms.
- Bake naming occurs in review, not style selection. No ambiguous “Brouillon/Local” labels.
- Hydration advice belongs with hydration control. Review lists actual choices, flour proportions and scheduling.
- Pizza exposes My dough/Pizzas immediately; bread exposes My dough/Fillings only after selecting a supported bread style. Continue sits above them. Generated dough exposes Plan/Recipe/Guide locally. Reading can collapse the header and bottom bar; upward scroll or Navigation restores them. See the latest navigation section below.
- Mobile header is 56px, hides after deliberate downward scrolling, returns upward; ignores small jitter. Setup progress and generated bake name scroll away. Controls retain practical touch targets.
- Latest iPhone safe-area fix (`44b7bac`): opaque action background reaches full width and bottom edge, with safe-area padding inside rather than transparent space below Continue.

### Header readability — 22 September 2026
- Header Menu and Save/Enregistrer use 16px Figtree, weight 500; Save has the subtle existing border color. Header actions have minimum 44px width/height.
- Mobile wordmark is 24px. Removed the obsolete below-373px hide rule; below 360px, header side padding is 0 and Menu/Save side padding is 6px to fit Back + wordmark + French Save + Menu.
- Existing 56px mobile header, scroll handling, callbacks, save guard and accessibility behavior remain unchanged.

### Flour and recipe data
- Flour catalogue was expanded/cleaned, premixes excluded, photographed products integrated locally. Historical migration checkpoint reported 244 pictured branded entries plus 12 generic types; re-count live data before making a new completeness claim.
- Preserve Caputo Cuoco and corrected product identities, French supermarket and Singapore purchasing relevance. Do not silently swap product photos or specifications. Inspect provenance and source records for edits.
- Main files: `lib/flourCatalogue.json`, `lib/flourDatabase.ts`, `lib/flourPhotoProvenance.json`, `lib/flourArchive.json` (the old `public/flour-database.json` was read by nothing and was removed in Round 57).
- Direct card selection does not require zoom. Details/photo are optional. Visible filters, inline catalogue expansion; first/second/third flour selection stays consistent.
- Manual flour entry has visible 48px white/bordered controls, optional name/W/protein, one “Utiliser cette farine” action. Hide unrelated Continue while editing. Scan cancellation preserves search; uncertain matches require confirmation/type selection.
- Total-formula baker percentages beside grams; stage additions remain unambiguous. Preferment instructions use computed quantities/storage; final-mix water is not repeated in preferment preparation.

### Pizza and baking journey
- Ingredients, base and occasion are primary filters; dessert is secondary. Preserve ANY/ALL ingredient filtering and corrected Quick mapping. Choosing an ingredient should not collapse the selection prematurely.
- Custom pizza creation is secondary to browsing. Selection review stays accessible after at least one choice; no large disabled review bar for empty selection.
- Search is 16px (avoids iOS input zoom); filter/quantity controls are >=44px. Shopping location wraps on narrow screens.
- Alternatives/suppliers belong in shopping, localized to France/Singapore (including ordinary supermarkets/specialists where appropriate). Preserve concise ingredient naming and substitute distinctions; do not claim retailer stock without evidence.
- Guide browsing previous/next is independent of optional completion. One help/signs path, no duplicated legacy navigation. Bread cooling has practical timing/readiness guidance.
- Baking queue cards open by touch or keyboard, sheets keep close/cooked counters reachable.

### Fermentation — latest important design change
- `3bb09af` replaces illustrative bell curves with **Planning visuel** / Visual schedule. Review found curve height was not calibrated to changing yeast dose and could imply unsupported readiness. Do not restore those curves casually.
- Separate preferment/starter and dough duration lanes. Direct dough uses one shorter lane.
- Biga/poolish preparation, starter feeds, applicable preferment fridge removal, mixing and baking dates/times stay visible beneath the diagram.
- Blue indicates exact scheduled cold intervals, excluding mixing, shaping gaps and preferment warm-up. Expandable dough fridge-entry/removal timestamps.
- Drag and keyboard 15-minute adjustments use existing scheduling callbacks. Actions and visual schedule show identical canonical minutes; display-only rounding was removed, including midnight date bugs.
- Solver biology helpers were not revalidated by this graphical redesign. Bars describe durations, not measured maturity. Read `docs/FERMENTATION-VISUAL-REVIEW-20260922.md`.

### Actionable fermentation windows — 22 September 2026
- User confirmed that a window is the desired model. Added one compact panel above both Actions and Visual schedule: recommended mixing range, planned-time marker, before / within / after the recommended window status, contextual explanation and adjustment action. Preserve existing duration/cold lanes.
- Same component in Simple and Custom, French and English. Preferment checks remain distinct; optional physical signs and temperatures appear in a disclosure. No decorative maturity curves or universal readiness guarantees.
- Commercial guidance uses the actual solver bounds, including style/flour/cold availability. Sourdough uses existing solver bounds, but contradictory hot-climate bounds and unsupported combinations show unavailable guidance instead of false green. Started/overdue/impossible plans retain distinct states.
- Adjustment opens and focuses the existing time editor. Explicit Valider / Done and Enter commit an edit; focus loss still commits. Safari touch does not reliably blur a field when tapping non-focusable text.
- Read `docs/FERMENTATION-WINDOWS-20260922.md` for rationale, test coverage and engine limitations. No dose, starter-ratio or production configuration change.

### Bounded availability repair — 22 September 2026
- Preserve one automatic protocol recommendation in Simple and Custom. Cold fermentation before and after balling/shaping is valid; no new protocol toggle is introduced.
- Shared half-open checks cover known active mixing/shaping spans and action points; passive autolyse and fermentation remain compatible with unavailability.
- Shaping and the second cold exit are checked together to retain existing minimum cold, warmup and proof time. Verified proposals retain the cold-phase count and require explicit acceptance to change mixing/baking time.
- Commercial proposals validate the selected direct/poolish/biga method, preparation/storage/warmup and advised mixing range for every candidate, then check preparation deadlines again on tap. Recurring availability is extended through the search horizon. Accepted plans survive the bake-key remount.
- Sourdough receives the clear conflicting action/time and manual planning controls, **not an automatic repair**: the starter solver can change feeds after a bake edit, so current green starter events cannot certify that new plan.
- No calibrated science formulas changed. Exact baseline comparison: 6,480 no-block schedules unchanged except added metadata. Read `docs/SCHEDULE-AVAILABILITY-20260922.md` and the final science gate in `docs/SCIENCE-REVIEW-20260922.md`.

## Verification and limits

**Latest availability repair verification:** [run 35689438983](https://github.com/RomaricErnst/baker-hub/actions/runs/35689438983) at `f39a68b` passed all **179 unit tests, i18n/build and 28/28 iPhone WebKit cases**. Existing 24 cases remain green; the four added cases cover explicit later-bake acceptance, stable parent times after remount, cleared conflicts and preserved two-phase cold fermentation at 320/375/390/430px. Artifact `10677462989` retains report/screenshots until 6 October 2026. Final application preview `dpl_G3T5GmRHSDQ7vuUAdeNv1onhiUZv` is READY and not production. Direct French deployed checks also confirmed the repair and both cold intervals. The earlier failed runs were obsolete source-shape assertions and a new test's incorrect English tab label; all were corrected without weakening behavioral assertions.


Latest fermentation verification: application `8e8d448`, test correction `efcfaad9`; run https://github.com/RomaricErnst/baker-hub/actions/runs/35680216465 passed all 167 unit tests, i18n/build and 24/24 iPhone WebKit checks. Artifact `10674932091` retains screenshots/report/traces for 14 days. Direct/poolish/biga/sourdough, both modes/languages and 320/375/390/430px were exercised. The current preview is READY, target preview. Live preview manual checks confirmed early/within/late feedback, explicit time confirmation, correction preserving bake time and matching visual view.

Science and blocker reviews are complete: `docs/SCIENCE-REVIEW-20260922.md` and `docs/BLOCKER-REVIEW-20260922.md`. Reviewers ran 47 and 18 targeted tests respectively and bounded production probes; no calibrated formula changes were justified. Preserve prior constants. Current summary corrections include advisory wording, neutral availability priority, a review-availability action, half-open interval edges and preheat/shaping points. Final post-review run https://github.com/RomaricErnst/baker-hub/actions/runs/35686741003 at `35952d1` passed all 170 unit tests, i18n/build and all 24 iPhone WebKit cases. The direct-dough case now also creates a custom block at bake time, verifies neutral conflict status and follows its availability action at all four widths. Final preview `dpl_C1Uxpi9KDrzeuQCDbvxGSq9TzzUB` is READY, preview target only.

Remaining limits after the bounded availability repair: untimed handling is not fully represented, automatic sourdough availability repair is deliberately withheld, and sourdough boundary conventions are not globally unified. Hot room-only sourdough window inconsistencies remain guarded/unavailable. A latent extreme mixed-RT dose discontinuity was found but not reached in 2,700 ordinary generated schedules; investigate restored/blocked reachability before changing its contract. Do not claim the whole engine is scientifically or exhaustively verified.

Historical migration baseline: 154 automated tests and TypeScript passed; Vercel READY. WebKit 26.6 iPhone simulation tested 375×600 and 390×664; iPad ingredient layout 768×900. Setup, flour/manual/scan UI, date changes/review, pizza pick/filter/detail/review/shop/prep/bake, ingredient/guide and bread cooling were exercised. Direct/biga/poolish/sourdough timeline rendering was checked, with pointer/keyboard changes agreeing with Actions. Deployed sourdough timeline checked too.

Do not overclaim:
- Physical iPhone Safari toolbar/keyboard behaviour and real camera capture are not reproduced fully by WebKit emulation. User's native screenshots can expose additional issues (as the footer did).
- Authenticated real cloud save/share/reopen was not fully exercised. Payload and failure paths have automated coverage; image-file scanning was checked separately.
- Numerical tests are not baking experiments or biological validation. Climate/humidity adjustments still need source-based judgment if revisited; don't infer scientific validity from green tests.
- Existing audit reports contain old unresolved/closed states. Reconcile each against code and evidence; don't blanket-close the original audit.

### Header verification — 22 September 2026
- Application commit `9a32a88` deployed READY to the preview above; no production promotion.
- Deployed Chrome checks: French and English setup Save changes to Enregistré/Saved and opens the existing account prompt; menu opens/closes; Escape closes and restores focus to Menu; language switching works.
- Measured deployed label styles: 16px / 500; Back, Menu and Save are 44px high, all >=44px wide. French unsaved text widths: Enregistrer 79.625px, Menu 40.3125px; Georgia wordmark at 28px measured 117.422px (24px estimate 100.65px). With the narrow CSS, total required width including Back and outer padding is about 306.6px at a 320px viewport.
- Narrow layouts were checked by source and measured width budget, **not rendered mobile emulation**: this cloud browser does not expose viewport resizing. Physical iPhone/keyboard/scroll behavior remains unverified here.
- Full local checkout/TypeScript/test suite could not run in this restricted network environment; the GitHub connector was used to edit the two files and Vercel confirmed a successful build. Existing earlier 154-test evidence is historical, not rerun for this change. Real authenticated cloud save remains unverified.

### Repeatable iPhone rendering checks
- `.github/workflows/iphone-webkit.yml` runs on code pushes to the migration branch only (or manual dispatch on that branch). It has read-only repository permissions and no deployment step.
- Installs pinned Playwright test tooling separately under `.ci-tools`; builds this exact commit and runs an isolated local app with fake Supabase configuration. No production credentials are used.
- `playwright.mobile.config.cjs` and `tests/mobile/header.spec.cjs` exercise WebKit with iPhone touch/mobile settings at 320, 375, 390 and 430px, in French and English.
- Checks rendered dimensions, header overlap/overflow, 56px header, 24px logo, 16px/500 labels, 44px targets, menu tap/close/Escape/focus, local draft save and account prompt, and language switching. Captures screenshots/geometry and failure traces as a 14-day GitHub Actions artifact.
- This is a local CI build audit, not a test of the protected Vercel deployment or authenticated cloud saving. Safari toolbar, keyboard, real camera and physical iPhone behavior remain out of scope.
- Final runner is `macos-14`, with Playwright 1.58.2 WebKit and iPhone 13 device parameters; custom viewport widths above. Use `localhost` and canonical English `/`, French `/fr`. This deliberately does not require Georgia font substitutes from Linux.
- **Verified result at commit `8f816ac`: all 8 WebKit cases passed (39.3 seconds), all 154 existing tests passed, i18n check and production build passed.** Run: https://github.com/RomaricErnst/baker-hub/actions/runs/35675704456 . Screenshot/report artifact: `10672534018` (expires 6 October 2026).
- The rendered audit supersedes the earlier source-only header assessment. It caught a 320px French logo/Save overlap on both Linux and macOS. Removing the narrow header's outer 8px padding on each side fixed it while preserving 24px logo, 16px/500 labels, 56px header and 44px targets. Screenshots at 320px and the 390px menu were visually inspected.
- Initial Linux run also hit English loopback redirects; these did not recur with macOS/localhost and canonical routes. No application routing was changed. Keyboard-focus restoration is tested from an explicitly keyboard-focused trigger, separately from touch taps (Safari taps do not necessarily focus buttons).
- Header/local-save/menu/language checks are now repeatable on this branch. This is not a complete application journey or physical iPhone acceptance test.

## Where to look

- `app/[locale]/page.tsx`: journey state, setup/review, sticky navigation.
- `app/components/Header.tsx`, `app/globals.css`, `app/hooks/useBottomNavHeight.ts`: menu/mobile bars/safe area.
- `FlourPicker.tsx`, `FlourScan.tsx`: flour selection/manual/scan.
- `SchedulePicker.tsx`, `FermentationReadiness.tsx`, `app/utils/fermentationAssessment.ts`, `FermentChart.tsx`, `app/utils.ts`: planner, visual timeline, engine. FermentChart still exports engine helpers used by the planner; preserve them during cleanup.
- `RecipeOutput.tsx`, `BakeGuide.tsx`: quantities and instructions.
- `ToppingSelector.tsx`, `app/components/pizzaParty/*`: pizza journey.
- `docs/WORDING-REVIEW-20260921.md`, `docs/MOBILE-WEBKIT-REVIEW-20260921.md`, `docs/FERMENTATION-VISUAL-REVIEW-20260922.md`: recent evidence.
- `docs/MIGRATION-STATUS.md`, `docs/POST-MIGRATION-AUDIT.md`: historical checkpoints and audit scope.
- `docs/continuation-reference/`: copied original audit inputs; historical findings need reconciliation.

## Run and verify

`npm install` as required by environment; then `npm run dev -- --webpack --port 3015`. Local `/fr` and `/en`. Checks: `npm test`, `npx tsc --noEmit`, `node scripts/check-i18n.js`. Run affected browser journeys, then deploy and verify the actual preview. Keep secrets in configured environment; never copy `.env.local` into Git or a prompt.

Mac verification tools used: agent-browser CLI plus Playwright WebKit. A new cloud environment must install its own tools/dependencies; it cannot rely on `/tmp` scripts or Mac executable paths. Browser hydration can lag initial HTML: wait for interactive readiness before judging clicks. Development HMR can reset test journeys. Too many leftover browser sessions previously stalled the server; close your test sessions. Do not mistake a reload, stale selector or dev overlay for an app bug.

## Backups and production

Original production baseline commit: `7a118048886dadb572c426d0643db1dedd4f5b80`; deployment `dpl_FSS7hWNWHWLWoceZmgHZsrXezYEB`. Main was not replaced by this migration work. Local archives remain under parent `backups/migration-20260920`; older archive `outputs/release-reference/bakerhub-live-7a118048.tar.gz`. Git history provides portable code recovery. Database/Storage are not included in code archives. Preview publication is authorized; don't silently promote main/production during a new task.

## Starting from a phone/new chat

Connect/open this repository and select the migration branch, then read this file. If a general chat cannot read the repository, attach this handoff; it can discuss feedback, but implementation also requires repository access. Do not assume conversation history or local Mac files transferred automatically. Confirm the branch and current commit before editing. Continue from the user's new feedback rather than restarting the migration or flour hunt.


## Historical product discussion — superseded by implementation below

Finish and verify the current fermentation work first. Romaric proposes a bread companion analogous to the pizza selection/toppings/shopping flow: optional sandwich recipes adapted to the chosen bread, quantities and a combined shopping list. Initial source audit: baguette exists in `BREAD_STYLES`; dedicated focaccia, bagel, pita, kebab-bread and ciabatta recipes were not found in the current catalogue. Bread families to validate before designing: focaccia, bagel, pita, bread suited to kebab, baguette; ciabatta is an additional candidate, not approved implementation. The user supplied Antico Fornaio focaccia menu photos as visual/appetite references (mortadella/pistachio, grilled vegetables, salmon, porchetta, etc.). Aim for roughly a dozen appealing recipes per supported family; for baguette, roughly ten fillings/sandwiches, not ten new dough formulas. Jambon-beurre and similar familiar choices should feature. Research current French popularity before ranking choices; no market claim established yet. No sandwich implementation, dough formula additions or catalogue edits have been made. Next step: audit supported breads and propose the module before implementing it.

A current concept example, not a national popularity ranking: [France Snacking, 7 September 2026 — La Cantina](https://www.snacking.fr/actualites/8230-Avec-La-Cantina-Jean-Francois-Monferran-se-relance-dans-le-snacking-italien/) describes panuozzi and focacce alongside pizzas in Saint-Étienne. Panuozzo could be a later bridge from the existing pizza dough journey, subject to its own preparation guide; it is not part of the current implementation.

## Bread and sandwich companion — 22 September 2026

User explicitly approved end-to-end implementation and preview publication after the fermentation work. Added eleven bread styles: focaccia, bagel, pocket pita, Greek pita, kebab bread, batbout, laffa, piadina, pan-bagnat bread, ciabatta and panuozzo. Existing baguette completes twelve sandwich families. Eighty-two bilingual recipes distinguish classics from inspired variations, including at least two lower-energy options per family. No national popularity ranking is claimed.

`app/utils/breadProfiles.ts` is the canonical new-style protocol/equipment/method/default source. New yeasted breads reuse the existing climate/fridge/dose engine without recalibrating coefficients. Piadina is explicitly unleavened with a rest/cook planner, no yeast or preferment. Bagel includes poaching; batbout contains actual weighed fine semolina, reflected in shopping and guide. Unsupported restored equipment, methods and timing are blocked rather than silently presented as valid protocols.

Optional `SandwichParty` follows choose → shopping → prepare → serve, with filling gram overrides, amount-sensitive checklists, serving/undo, local/cloud snapshot and rebake/share support. `sandwichParty` is independent of existing pizza selections; no database migration. Fillings do not silently change dough. Bread quantities count sandwiches separately from loaves and show reference baked-bread grams; a raw-dough upper-bound warning avoids promising an unmeasured cooked yield.

Nutrition is approximate generic-food energy including the stated bread portion, not verified nutrient analysis or an estimate of the user's exact customized dough. “Lighter” compares actual energy against the same family's classic recipes at their listed portions and is recomputed after customization. No medical health promise. See `docs/SANDWICH-RECIPES.md` and `docs/BREAD-SANDWICH-SCIENCE.md` for provenance and limits.

Eleven bread images and the griddle tile match the existing rustic catalogue; source prompts and final paths are in `docs/BREAD-IMAGE-PROMPTS.md`. They are illustrations of bread families, not photographs of tested baking outcomes.

Verification additions: bread climate/method matrices, exact flour mass, independent nutrition checks, bilingual guide rendering, persistence/share/rebake tests and twelve new macOS iPhone-WebKit checks across 320/375/390/430 widths. Final CI/deployment evidence is recorded after execution; do not treat authored browser tests as passed before that evidence exists. Production remains untouched.

## Navigation and companion alignment — continuation 22 September 2026

User requested early Pizza/filling access, agent-led navigation review, Safari vertical-space care, clear recipe/protocol destinations, and preview publication. Two independent reviews recommended stable hierarchy rather than adding bottom tabs after generation.

- No bottom bar on the initial Pizza/Bread chooser. Pizza then shows **Ma pâte / My dough** and **Pizzas** immediately. Per the latest user correction, bread shows **Ma pâte / My dough** and **Garnitures / Fillings** only after choosing a supported bread style.
- After recipe generation, dough has local **Plan / Recette / Protocole** (EN Plan / Recipe / Guide). The bottom dough button resumes its last visited view; tapping its current destination does nothing. Plan explicitly opens the choices overview.
- Both companions share `CompanionSteps`. Bread-specific names belong in headings (bagels, pitas, focaccias), not the fixed destination label. Traditional breads precede sandwich additions.
- Fillings use the selected bread directly, with no second family picker. Quantities autosave; changing to another bread in the same family retains fillings, while changing to an incompatible family asks before clearing. Early shopping explicitly excludes unconfigured dough and offers Finish my dough. Local/language/cloud restore paths preserve early companion destinations.
- Sandwich browsing adopts pizza photo proportions, concise cards, search, a selected-only Review selection action and quantity review sheet.
- Deliberate downward scroll hides the header; outside setup it also collapses bottom destinations and browsing actions. Upward movement, page boundaries, destination changes or a compact Navigation reveal control restore access. Setup keeps its bottom destinations and Continue. Focused navigation does not disappear. Reduced motion is honored; mobile keyboard shrink hides fixed bars.
- Resize observer updates defer to animation frames rather than mutating observed layout during delivery. No fermentation formulas changed.

Verification checkpoint: local 222 unit tests passed before the final scroll refinements; 10 affected tests and TypeScript passed afterward. Final build / macOS WebKit / preview evidence must be recorded after completion. Local WebKit download succeeded but launch lacked system libraries; native Safari browser toolbar and keyboard behavior remain unverified. Added 20 browser checks across four widths for early discovery, preserved selections/steps, generated local navigation and scrolling. Do not call authored tests passed until CI evidence exists.

The user briefly requested an inline prototype, then explicitly chose to test the online preview instead. Continue preview-only; no production promotion.

## Latest correction — bread-first garnitures and tartines

User requested fillings only after bread selection and tartines for traditional loaves, including avocado and egg. Added six bilingual tartines (88 companion recipes total /13 families). Campagne, levain, complet, seigle and mie map to tartines; brioche, viennois and fougasse have no companion destination pending suitable content. Tartine quantities count60g baked-bread portions (one large or several small slices), not loaves. The chosen bread name/image remains visible; avocado-and-egg uses the existing hard-boiled egg ingredient. No fermentation formula changes.

CI35708067892 on9e66b73 finished47/64 mobile tests passed. Failures:8 hidden selection CTA after dialog close,4 outdated Baguette quantity labels,4 container-geometry assertions despite visually separated Continue,1 recipe overflow326px at 320px. Parent/agent visually reviewed320/390/430 screenshots. Modal close now reveals navigation/actions without scrolling focused controls; keyboard hiding also covers landscape widths. Tests now follow bread-first selection, measure real buttons, await full reveal height and log overflow contributors. Rerun evidence pending. Local226 unit tests and TypeScript passed after tartine changes.

## Missing final setup action — user screenshot IMG_4019

The user showed the custom Fine-tune screen without a next action while bottom tabs remained visible. `StepPage` had a null-action branch when step summaries were populated but protocol generation remained blocked. `SetupReview` also omitted its action in that state. `setupBlocker.ts` now names the outstanding issue and routes to the relevant equipment, method, flour or planning step. A missing starter plan shows “Compléter le plan →”. Neither recipe validation nor baking calculations are bypassed. Added real rendered-component/unit tests and 8 mobile cases for Fine-tune and Review correction, visibility above bottom tabs and routing to Plan.

Navigation/tartine app commit 42da084 passed all72 iPhone WebKit tests in CI 35712064741, including the repaired320px recipe footer. Agent reviewed320/390px tartines and hidden/revealed bars. Final test-only commit `dfceeecd` on the same application code passed CI 35713615578: 230 unit tests, production build, and all 80 iPhone WebKit cases. Native iOS browser toolbar/keyboard animation is not reproduced by desktop WebKit device emulation.

## Final verified checkpoint

Application `c6193fb`; test correction `dfceeecd`. CI [35713615578](https://github.com/RomaricErnst/baker-hub/actions/runs/35713615578) passed 230/230 unit tests, build, 80/80 macOS iPhone-WebKit tests across 320/375/390/430 widths. The earlier 4 review-case failures were a test selector matching an additional hidden status; the visible status assertion now passes, including actual correction routing. Agent and parent inspected corrected 320px Fine-tune, choices review and recipe-footer screenshots, plus 320/390px tartines and reading navigation.

Preview build `dpl_G3T5GmRHSDQ7vuUAdeNv1onhiUZv` is READY for the application commit. Test-only build `dpl_7jnD23V1v98eikPX9wByajy3iGnC` is READY with identical app behavior. Production remains untouched. See `docs/NAVIGATION-REVIEW-20260922.md` for behavior, evidence and emulation limits. Continue from user feedback on the live preview; do not restart the implementation.

## Scheduling consistency — 25 September 2026

User authorized implementation on `codex/navigation-polish-20260923`, independent scientific/interaction reviews, and preview publication only. Preserve the existing conditional mixer-batch question, scroll restoration and single-tap flour fixes from `25e9d87`.

Reproduced the stale warning and disappearing Reset on the old preview before editing. The reproduction used Custom Neapolitan, Caputo Nuvola, stand mixer, 22°C kitchen, cold poolish, Saturday26 September19:30 bake, weekday09–18 blocks and custom Friday06:45–08:00/08:00–09:00 blocks. Moving poolish08:15 to06:30 cleared the actual conflict but left the old global warning; confirmed manual times survived reload but Reset did not. Original screenshot recipe/temperatures are unknown. The automated regression instead explicitly fixes Singapore2026-09-25 08:49, Neapolitan4×260g, spiral mixer, instant yeast, kitchen22°C/fridge5°C, cold poolish11h and Saturday19:30 bake. These are stated fixture assumptions, not recovered user data or physical baking validation.

Changes:

- `validateScheduleCandidate` and production-builder validation serve complete committed/draft plans; messages, selected-time check, slot probes, confirmation and Continue use that same contract. A valid hypothetical replacement cannot certify an invalid displayed plan. Async slot batches capture one validator and discard cancelled work.
- Availability changes run bounded joint preparation/mixing search at fixed bake and storage mode, respecting modeled hands-on durations and explicit absolute manual pins. Passive fermentation can span blocked periods. Sourdough probes preserve historical actions and future cold-storage sequence and validate the entire displayed feed/mixing plan.
- Timing override identity is normalized and persisted with the recipe. Apply commits dependent times and metadata together; Cancel discards only drafts. One Reset remains through confirmation/reload and clears timing overrides, recomputing from current model inputs and current availability. Blocks are retained. Reset now starts at the current model recommendation rather than accepting an old valid manual time.
- Invalid committed schedules cannot Continue/generate in either mode. Candidate-derived inline warnings replace stale/duplicate panels. Custom block removal matches the actual block, preserving presets. A small green selected-time check disambiguates valid times exactly at the end of hatching.

Published implementation checkpoints: `b2239d8` and `c984e60`. CI [36089442827](https://github.com/RomaricErnst/baker-hub/actions/runs/36089442827) passed300 unit tests, build and180/180 macOS iPhone-WebKit cases at320/375/390/430px. Independent reviewer parsed all180 results and inspected320/390 screenshots. The final continuation/reset/selected-check refinements require the subsequent final evidence below. See `docs/SCHEDULING-INDEPENDENT-REVIEW-20260925.md` for independent findings and fixes.

Live preview checks also confirmed blocked23:00 poolish disables confirmation, the22:45 suggestion clears the warning immediately, Apply retains Reset, and Reset recomputes18:00 poolish/07:00 mixing at unchanged19:30 bake with current work/night/custom blocks retained.

Limits: no biological coefficients changed. Green means compatible with the existing estimated model, not experimentally verified maturity. Search is bounded, not a proof of impossibility. Folds described in the guide are absent from availability validation entirely. Preferment/feed/no-knead combining, fridge transfers and preheat initiation are timestamp-only checks; divide/shaping has an active span only in the two-cold-phase branch. Complete hands-on availability/duration coverage is not claimed. Elapsed preparation is conservatively preserved because the current model cannot distinguish completed work from an expired unstarted recommendation. Physical iPhone Safari/toolbar behavior and authenticated cloud-save are not covered by desktop WebKit/local-session browser evidence. Non-quarter-hour bake anchors rejected by canonical validation still reflect the historical builder's rounding limitation.

Stricter verification caught eight Reset failures in CI36090466356 (172 other browser cases and302 unit tests passed): `renderSweetCenter` still clamped the current manual offset. Commit `89f0f8b` seeds from the independent existing `_optimalMix` calculation instead. The same commit adds the selected-valid check and real pointer-drag, overlapping midnight/duration-boundary, remove/replace-block and Back/reopen browser scenarios (192 width cases total). Custom blocks currently support remove/replace rather than inline editing. Independent reviewers checked the exact correction and final live desktop screenshot. Final runtime evidence follows after CI36091509127 completes; do not treat pending tests as passed.

CI36091509127 on `89f0f8b` passed302 unit tests/build and188/192 browser cases, including all Reset, selected-marker, real dragging, overlap/duration-boundary and scientific-path cases. Four new navigation assertions wrongly expected Continue from step8 to return to the already-answered planning step9; captured pages showed the intended next unanswered step10 (Fine-tune). The test now follows that behavior, opens planning with Previous, then checks browser Back/Forward and unchanged persisted overrides. Application code is unchanged by this test correction. Final rerun evidence remains pending.

### Final verified scheduling checkpoint

Application `89f0f8b`; test correction `5a7845f`. CI [36092548019](https://github.com/RomaricErnst/baker-hub/actions/runs/36092548019) **SUCCESS:302/302 unit/component tests, build and192/192 macOS iPhone-WebKit cases**, including corrected reopening/Back/Forward at all four widths. Final artifact10846621932 contains screenshots/report. The 192 cases include48 scheduling-feedback checks plus existing calendar, navigation, batch, flour and header regressions; they are not192 distinct recipe protocols or a complete Cartesian product of every method/mode/language.

Verified scenarios include no blockers then work/night/custom add/remove; custom remove/replace; overlapping midnight periods; a free action start whose modeled duration crosses a block; exact exclusive endpoints; fixed-bake automatic poolish repair in both modes; blocked-window rejection with no green slots; manual invalid/valid feedback and Cancel; persisted manual pins/Reset through reload; Reset recomputing a different recommendation from current blockers; real pointer dragging with stable axes and final-result consistency; rapid biga night toggles; direct, poolish, biga, room-temperature and week-old refrigerated starter paths; starter feeds and peak constraints; French/English,320/375/390/430 widths. Native physical-iPhone touch/toolbar behavior remains untested.

Preview deployment `dpl_8X29hbhcTAygzSWNZQEXvU985YjH` is READY for `5a7845f`, with the same application code as `dpl_5z8u9tgtMmUFKsrx1zxV98eAhAKx`. Stable preview: https://baker-hub-git-codex-navigation-po-c489c6-thebaker-hubs-projects.vercel.app/fr . Parent verified final live warning clearing, Apply/Reset and Previous/Continue/Back/Forward with retained manual times. Independent reviewers inspected actual320/390px final-application screenshots and final desktop Reset proof; material findings were fixed. Production was not promoted. Documentation-only continuation may change deployment SHA without changing the verified app.

The stated model limits above remain deliberate disclosures, not passed scientific experiments. In particular, fold availability is not modeled, some handling is point-only, elapsed-versus-completed work is not explicitly distinguished, and authenticated cloud save was not exercised end-to-end.


## Recommendation-first scheduling prototype — 25 September 2026

Published app/test commit `2577e09bff2e59b71f6c8c264627f9048362fb0d` on the same preview branch. Organisation now has compact inline step progress. The target explicitly means first pizza/bread oven entry, with saved date/time above collapsed presets. Key actions show recommended times and compatible windows before editing; Modifier opens a horizontal slider plus exact input. Full-candidate probes may move automatic dependent actions while preserving explicit pins. Apply/Cancel, current conflict/correction and persistent return to current recommendation remain available. No biological coefficients changed. See `docs/SCHEDULING-DESIGN-EVOLUTION-20260925.md` for the original Simple horizontal bar / Advanced diamonds and graph history and acceptance criteria.

This revision also shares the existing generic guide fold offsets with availability validation. The earlier statement that all folds are absent is superseded: conditional bread-specific folds remain unmodeled, and unspecified handling durations remain point checks. Commercial preferment and starter-feed editing can replan automatic mixing within the existing bounded model.

Evidence: 310 local unit/component tests and TypeScript passed; first published CI36114598647 passed310 tests/build and182/204 mobile cases. Independent reviewer inspected320/390 screenshots: compact bar, green ranges and exact input are readable. The22 failures were8 outdated collapsed-preheat assertions,4 EnglishBack labels,4 obsolete invalid fixtures now repaired by coupled replanning, and6 footer hit tests without actual scrolling. Corrections retain strict hit testing, center-scroll controls and add focus scroll margins. Final rerun [36116727097](https://github.com/RomaricErnst/baker-hub/actions/runs/36116727097) is IN PROGRESS; do not claim204 passed until its result is checked. New preview deployment `dpl_5sLJ91TsB5WUG1vv5Z15JHHdSSrm` was BUILDING at this checkpoint.

Parent live-browser checks on preceding app commitde49196b confirmed fixed oven time through preset/block/edit/reload, horizontal editing and dependent mixing changes, invalid rejection and nearest valid correction, Apply and persistent Reset. Production remains untouched. Next: inspect final CI/deployment, fix any remaining material failures, then record exact completion evidence.


## Explicit preferment lock and touch interaction — 26 September 2026

User supplied a115s physical-iPhone recording showing Safari chrome movement before a second tap, Vercel toolbar interference near Modifier, and preferment15:00 staying fixed after mixing changes. Authorized all proposed fixes, preview only. Previous final CI36116727097 is now verified SUCCESS:310 unit tests/build and204/204 WebKit cases. Those tests did not establish native Safari chrome behavior.

Current changes: remove After baking from planning (guide cooling instructions remain); offer alternative bake presets only before choosing or when the current candidate is invalid. Commercial preferment follows the existing getPrefOptH recommendation when mixing is edited unless explicitly locked. New persisted prefLocked flag requires a valid pref timestamp; legacy edited preferment timestamps remain saved but are released on a subsequent mixing edit unless explicitly locked. Checkbox exposed in its editor and remains visible when locked. Apply/Cancel remain transactional, full-candidate validation still guards commits; reset is above key actions.

Native range drags update local time immediately, suspend slot probing/valid markings during the gesture and solve on release. Keyboard/exact input still apply drafts immediately. Slot probes yield per candidate and restart after120ms. Touch footer lifted24px from browser edge; header auto-hide is held while a control pointer is down and touch header animation removed. Vercel toolbar host hidden only when VERCEL_ENV=preview; dashboard settings required login, so injection setting was not changed. Native Safari absorption of first touch cannot be proven fixed by emulator.

Local311 tests passed and TypeScript passed during development. New browser regression covers automatic following, explicit lock/unlock, persistence and reset placement. Final CI/deployment/live verification pending; do not claim these new cases passed yet. No biological coefficients changed.

Follow-up preview app `ac7811efbe338d36b67ea3635bd93facf676d988` (local62438d5) is READY at deployment `dpl_EBFesarpsAkfUKBNBgjXSySfzFJU`. First runs were cancelled by corrective pushes after failures: WebKit range did not move with explicit pointer capture, lifted footer obscured the fillings-card center at320px, calendar expectation retained an obsolete12h rather than existing15h optimum, and unlock fixture was constrained by earliest future preparation. Removed range pointer capture (window pointerup/cancel provides cleanup), added footer spacing/scroll margin, and moved the lock scenario to future morning while retaining strict assertions. Live final preview real drag moved mixing07:00→08:45 and preferment18:00→19:45 at unchanged19:30 bake. Saved lock survived reload; reset removed lock and returned18:00/07:00 while retaining nights. Current CI36206213167 pending completion; do not report success until verified.

Final evidence: CI36206213167 passed311 unit tests/build and200/208 browser cases, including every scheduling, drag, lock/unlock/reset and persistence check at all four widths. Its eight failures were the same fillings-card hit-target check in both modes across four widths: scrollIntoViewIfNeeded left its center beneath the lifted sticky action bar. Test-only commit `1b126dd1f9297341133602d0211e8981482accdd` centers the card as a user can by scrolling and retains the strict elementFromPoint plus single-tap assertions. Final CI [36206997524](https://github.com/RomaricErnst/baker-hub/actions/runs/36206997524) is SUCCESS:311/311 unit tests, build and208/208 WebKit cases. Application is unchanged from `ac7811e`; preview deployment `dpl_Eq6pMeRdHN16TfjMZt3x8zkJo73X` is READY. Actual320/390px horizontal-editor screenshots were inspected; controls fit, and the390px completed result shows the green compatible band. The320px capture occurred during explicitly labeled slot calculation. Live checks establish automatic following, explicit lock/reload and reset, not native Safari chrome absorption. Production was not promoted.

## Linked scheduling editor and guided repair — 26 September 2026

User authorized all recommended UX improvements after a second139s iPhone recording, explicitly asking to open both sliders together. Application/test commit `b5f71b2a0c86ddb51ca145228c5c66a7f13513e7` (local47fb724) is deployed READY as `dpl_4BBvVnY3xtuC6Q7VpfSjkrYPPJP9` on the existing preview branch. No production promotion.

- Either Modify opens one shared panel with both horizontal controls, related-time recap, retained oven target and one Apply/Cancel. Automatic preferment following and explicit locking are retained. Draft consequence text identifies the moved dependent action; reset remains above the plan.
- Conflict notes follow the responsible action, rather than the last edited row. Recommendation/custom/draft/conflict/drag states are distinct. Alternative oven times use canonical whole-plan search with recurring availability and explicit locks, and commit the validated plan atomically; obsolete unlocked preferment metadata is released.
- Video case diagnosis: under the stated Neapolitan/cold-poolish fixture, Saturday noon + Sunday11:30 bake + nights blocked yields no supported fixed-bake result in the bounded model. Sunday19:30 does. The fix is a verified alternative and explanatory path, not relaxed fermentation bounds or a claim that the solver never ran.
- Mobile setup header no longer hides/reveals on scroll. Step actions and coarse-pointer batch actions are in normal document flow, removing the old lifted sticky bar that could cover controls. Step changes blur stale focus, reset before paint and stop delayed scroll settling upon user interaction. Clock display faces use24h while preserving native pickers. Availability presets have clear unselected contrast and aria-pressed.

Local311 unit tests and TypeScript passed. CI36217830134 completed201/216 WebKit width cases successfully. Fifteen failures: seven navigation controls were scrolled out of view again by the new250ms reset; four new coupling checks incorrectly expected preferment to leave its earliest future slot; four new alternative checks searched19:30 instead of the actual French19h30. Artifact10898735222 confirms the proposed Sunday19h30 and the valid unchanged9h preferment/22h mix. Removed delayed reset and stop frame settling after a nonzero scroll; retained strict hit tests. Coupling regression now checks both a legitimately retained preferment and a future-morning edit that must move it. Feedback says “conservé” when unchanged instead of falsely “recalé”. Final rerun pending.

Vercel deployment build is successful. Live preview UI verification is blocked this turn: automatic browser approval denied the redirect to generic Vercel login as outside the scoped preview and potentially exposing unrelated account content. Do not circumvent it; inspect CI artifacts instead. Native physical-iPhone first-tap/browser-chrome behavior remains unproven.

Final application/test commit `efe807280d8bd3c857830edb58366936c2452e3c` (localaf1d520): CI [36225435962](https://github.com/RomaricErnst/baker-hub/actions/runs/36225435962) is SUCCESS,311 unit tests/build and216/216 WebKit cases across320/375/390/430px. All15 prior failures are resolved with the strict navigation hit checks unchanged. Both simultaneous editors, retained-versus-moved preferment, Cancel, explicit lock/reset, and applying the verified Sunday19h30 alternative with nights retained pass. Artifact10900198247 contains the final reports and screenshots. Deployment `dpl_DVuc3Cm4AHgP9ksjv3DdiWPttFft` is READY and assigned to the stable preview alias. Production unchanged; native Safari browser-chrome absorption remains a separate physical-device validation limit.

Final narrow and wider linked-editor captures reviewed: both green ranges, the linked16:15 preferment/07:15 mixing recap, retained19:30 oven target, lock, exact24h entries and common Apply/Cancel are readable. This is a scrollable shared panel, not a promise that both full sliders fit simultaneously in a single phone viewport. Scoped screenshots include a sticky-header overlay at their top; automated single-tap/header/scroll checks pass separately. No physical-device confirmation is implied.

## Compact chronological scheduling — 26 September 2026

User approved the inline vertical chronology and explicitly authorized deploying the recommended prototype. It replaces the shared horizontal-slider panel, preserving its real solver and transactional edits. The neutral spine expresses event order, not elapsed duration. Days group once; one selected time editor replaces that row's displayed time, with exact date/time and ±30 minute controls. Related event times remain visible; compatible windows are computed only for the selected event. Apply/Cancel appear only for changed drafts. Existing fixed oven target, availability constraints, guided corrections and return to recommendation remain.

Following independent UX reviews, the explicit keep-time choice moves into the mixing editor, with a brief explanation of automatic preparation recalculation. Preparation rows show “Heure conservée” only for explicit choices. Poolish/biga and future sourdough pre-mix feeds use the same interaction; new feedLocked metadata persists the latter choice. Historical starter actions and calculated transfers remain read-only. No biological coefficients changed. Local verification and preview CI/deployment results are pending at this checkpoint. Native Safari browser-chrome first-touch absorption still requires physical-device confirmation; use the authorized CI workflow/artifacts, not the previously blocked generic Vercel login route.

Compact timeline app/test commit ecdef3bb6883d9aba34bab6407d676244c3f3993 (local3010f81) is deployed READY as dpl_6SpopxgnZKjBbpJYxEYE2h3gek7W on the stable preview alias. CI36232980883 passed314 unit tests/build and216/224 mobile cases. The eight failures are the same adapted sourdough exact-entry assertion across RT/fridge and four widths: expected raw candidate seconds/milliseconds although datetime-local entry deliberately supplies minute precision. Correct the test expectation to the entered local minute without relaxing equality. New keep-only sourdough Apply, lock/reload/release/reset, historical immutability, compact editor/step taps, availability and poolish coupling passed at all four widths. Final rerun pending; production untouched.

Final compact-timeline verification: the corrected test-only commit b3d9c3bf61b8f0e058bc2b42a31bcb0922e60f21 (local76b543b) passes the iPhone interaction step in CI36233696870, with unit tests and build also successful. Preview dpl_7LZBxbAH4odey5kFcUcxAXbRsbPm is READY; application code is unchanged from ecdef3b. Reviewed actual320/390px poolish timeline captures and390px sourdough final-feed capture from artifact10903311647: day grouping, one active exact editor, ±30 controls, linked times, Apply/Cancel, and green sourdough compatible-window text are readable. Scoped poolish captures include the sticky header at the top and show the explicitly labeled window-calculation state immediately after switching rows; separate assertions wait for final calculations. Full physical Safari chrome behavior remains unverified.

CI36233696870 is now complete SUCCESS:314/314 unit tests, build and224/224 WebKit scenarios across320/375/390/430px. Final report artifact10903227648. All eight exact-entry precision assertions pass after matching the entered minute; no application change was required. Deployment and final validation are complete.

## Discreet selected-style edit — 26 September 2026

User approved replacing the oversized quantity-page “Changer de pizza/pain” button with a small inline “Modifier” (“Edit”) beside the selected style/bread. The control has no filled surface/border, retains a44px touch target and contextual accessible name, and wraps safely on narrow layouts. Its existing return-to-style handler and retained choices are unchanged. Adapted the two existing bread-return browser selectors to the new accessible name. TypeScript and test syntax checks passed; preview build verification follows publication. This cosmetic change does not claim a fresh224-case browser result.

## Page-arrival scroll coordination — 26 September 2026

User reports the mode-choice heading still clipped under Organisation on physical Safari and asks for a navigation-wide fix. Common page-key resets already exist, but finish after two frames; keyboard/toolbar viewport changes can arrive later. New shared usePageTop handles committed page keys, browser pageshow and late viewport resize until the first new deliberate interaction. It preserves manual scroll and avoids delayed timer-based jumps. Applied to both new-bake and existing-base journeys. Removed competing delayed recipe-results scrolls and SandwichParty's pre-commit scroll when parent navigation owns the transition. Header focus restoration uses preventScroll; header height is measured before paint; navigator top no longer animates, and browser anchoring is disabled across the shared page root. Navigation tests now assert top arrival in the all-sections helper, plus a targeted delayed-viewport/BFCache case that checks the heading's top edge and deliberate-scroll preservation. This simulates viewport events, not native Safari chrome; physical-device confirmation remains necessary. Preview verification pending.

Initial arrival CI36235811878 passed314 unit tests/build and222/228 WebKit cases. Six320px failures exposed a competing BakeGuide activation scroll to the remembered instruction (scrollY325, hardcoded120px header). Restrict guide scrolling to explicit next/previous actions within the same phase; section arrival now retains page top, while internal movement uses actual header bounds. Pageshow also blurs stale focus. Local TypeScript and314 tests passed after this correction; final preview CI pending.

User's latest visual feedback: align Organisation and the step control on a shared text baseline, underline the step label and use a drawn chevron while retaining44px touch height. Remove the estimated preferment gram sentence; retain the suggested flour percentage and rationale disclosure. Replace the schedule's platform-dependent arrow emoji with a discreet underlined Modifier/Edit inside the existing contextual time button. These changes are included in the same preview update; production remains untouched.

Latest visual/navigation application commit63b168d348dddac3138965597fe002fdd585e4b5 is deployed READY. CI36237241733 stopped on the pre-existing preferment guidance assertion requiring gram quantities, which the user explicitly requested removing. Updated that assertion to require no estimated gram sentence while retaining bilingual rationale checks; local314/314 tests pass. Test-only commit266d2356a7a40c6ead4a4f0e77788b675a4a14e9 is deployed READY as dpl_8nhnzP5HVhd7ABs81C7UMgLgfsEA; full mobile run36237412748 is still pending. Do not claim final228-case success before checking this run.

New user feedback (discussion, not yet implemented): Simple wrap journey still requires too many clicks; group its easier protocol, provide ingredient substitutions, add Mexican-inspired filling options. Source review: simple setup has distinct equipment/climate/yeast/planning steps; piadina omits yeast but still traverses kitchen/setup. Current laffa is yeasted and oven-cooked, piadina is unleavened and pan-cooked: do not silently turn laffa into an unfermented tortilla. Recommended direction shared: quantity+filling then ready recipe, defaults editable in place, one grouped preparation/rest/cooking/filling protocol. Structured substitutions must update ingredients, shopping and instructions, not merely append a note. Proposed Mexican-inspired concepts: chicken/peppers/lime; black beans/corn/avocado; mushroom/peppers/cheese. No new dough formula, substitutions or recipes have been deployed.

Physical Safari screenshot IMG_4180 still shows the mode heading covered after the previous update, despite CI36237412748 completing SUCCESS (314 tests/build and228 WebKit scenarios). Do not treat the emulator pass as resolution of this report. Code review found an uncovered arrival path: late window/visualViewport scrolling without resize. usePageTop now repairs a small unrequested arrival offset when it leaves the visible page title behind the sticky bars; any new deliberate interaction still ends landing ownership, and deeper programmatic travel is preserved. Added no-resize window-scroll and visualViewport-scroll checks before the existing resize/manual-scroll/BFCache assertions. This addresses a plausible missing event path, not a physically reproduced root cause; updated CI and physical Safari validation pending.

27 September: CI36238391418 also passed, but user confirmed clipping persisted. Reviewed the supplied40s screen recording (06-36-26): scrolling quantity to its bottom, opening mode, and several later setup transitions leave headings beneath Organisation; mixing and climate can appear clear. New structural correction puts Organisation's navigator in normal flow inside the existing sticky header, rather than a second independent sticky layer inside main content. The combined block reserves its full height before the title; other destinations retain their existing navigation. This removes the independent setup sticky-position dependency, without claiming native Safari reproduction. Expanded the regression to scroll quantity and expand the viewport before entering mode, and assert the navigator is static within the header. Removed redundant Touch a time hint now that time buttons say Modifier/Edit. TypeScript and314 local tests pass; preview CI and physical-device confirmation pending. No wrap changes or production deployment.

27 September wood-oven content: user supplied19-point Vito Iacopelli video summary and requested only genuinely missing contextual help. Reviewed primary manufacturer guidance and mapped every point in docs/WOOD-OVEN-CONTENT-AUDIT.md. Add bilingual FAQs within existing pizza-oven Preheat/Bake help, not new main-flow text; fuel-dependent questions are explicit because fuel is not stored. Qualify masonry vs basket fire placement, wet cleaning, log stands, wood species, door and ash practices; dome lifting is finishing heat, not promised smoke flavour. Replace conflicting domestic broiler/parchment/fixed-recovery FAQ in this branch and adjust existing turn instruction to wait for a set base. No bread/fermentation changes. Validation/deployment pending. Previous single-header CI36277181751 status checked separately; physical Safari confirmation remains necessary.

27 September07:28SG: user still reports title clipping after the combined sticky-header preview. Remove sticky positioning from Organisation entirely: the existing header/navigation block remains in normal document flow (relative, top0, no hide animation). Trade-off explicitly explained: setup navigation scrolls away while reading; page transitions still reset to top. Other destinations retain sticky navigation. Updated regression keeps scrollY0 on real arrival/resize/pageshow and reload, but synthetic unrequested scroll now checks an unobscured heading rather than requiring a compensating reset; also asserts the header travels with the document on deliberate scrolling. This removes application-header overlap structurally, not another timing workaround. TypeScript/test syntax pass; preview and mobile verification pending; physical-device result not claimed.
