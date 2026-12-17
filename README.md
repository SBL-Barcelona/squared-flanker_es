# Flanker Squared (Spanish) for Qualtrics + Prolific

Flanker Squared task from Burgoyne et al. (2023), adapted from Liceralde & Burgoyne's jsPsych port
(https://doi.org/10.5281/zenodo.8313315, CC BY-NC-SA 4.0). Task logic, stimuli, timing (30 s practice,
90 s main block) and scoring (+1 correct, −1 error) are unchanged. Takes about 4 minutes.

What changed: Flanker only; Spanish instructions; the Prolific ID is read from the URL; no data are
stored anywhere by the task itself. At the end the browser goes back to Qualtrics with the results in
the URL, and Qualtrics stores them as embedded data.

## Flow

    Prolific -> Qualtrics survey 1 (dilemmas, questionnaires)
             -> this task (?PROLIFIC_PID=...)
             -> Qualtrics survey 2 (stores the task results, 1 screen)
             -> Prolific completion URL

## 1. Host the task (GitHub Pages)

1. New GitHub repository (it can be public: it holds only the task code, never data), upload the
   contents of this folder (index.html at the top).
2. Settings -> Pages -> Deploy from branch -> main, / (root).
3. The task is then at `https://<user>.github.io/<repo>/`.
4. Test it: `https://<user>.github.io/<repo>/?PROLIFIC_PID=test1`.

## 2. Edit one line in flanker.js

    var RETURN_URL = "https://YOUR_UNIVERSITY.qualtrics.com/jfe/form/SV_XXXXXXXXXXXXXXX";

Put the address of Qualtrics survey 2 there.

## 3. Qualtrics survey 1

- Survey Flow, first element: Embedded Data `PROLIFIC_PID`, `STUDY_ID`, `SESSION_ID` (no values; Qualtrics
  takes them from the Prolific URL).
- End of Survey -> Redirect to a URL:

      https://<user>.github.io/<repo>/?PROLIFIC_PID=${e://Field/PROLIFIC_PID}&STUDY_ID=${e://Field/STUDY_ID}&SESSION_ID=${e://Field/SESSION_ID}

## 4. Qualtrics survey 2

- Survey Flow, first element: Embedded Data with these fields, all without values:

      PROLIFIC_PID STUDY_ID SESSION_ID flk_done flk_score flk_n flk_acc flk_meanrt
      flk_s1 flk_s2 flk_s3 flk_s4 flk_rt1 flk_rt2 flk_rt3 flk_rt4
      flk_prac_score flk_prac_n flk_blur flk_fsexit flk_trials

- One descriptive-text screen ("Gracias, pulsa la flecha para terminar").
- End of Survey -> Redirect to `https://app.prolific.com/submissions/complete?cc=<YOUR_CODE>`.
- Merge with survey 1 by PROLIFIC_PID.

## Variables returned

| Field | Meaning |
|---|---|
| flk_score | Final score of the 90-s block (correct − errors). **The attention-control measure.** |
| flk_n, flk_acc, flk_meanrt | Trials answered, proportion correct, mean RT (ms) in the main block |
| flk_s1..s4, flk_rt1..rt4 | Score and mean RT per condition: 1 fully congruent; 2 stimulus congruent / response incongruent; 3 stimulus incongruent / response congruent; 4 fully incongruent |
| flk_prac_score, flk_prac_n | Practice score and trials |
| flk_blur, flk_fsexit | Times the participant left the window / left full screen (exclusion checks) |
| flk_trials | Every main-block trial, separated by `.`: 1 hex digit item (0–f, the row of `stimuli_flanker`), 1 digit accuracy, then RT in ms. `a1712` = item 10, correct, 712 ms |

The trial cut by the 90-s timeout is excluded from all summaries, as in the original code.

Decode `flk_trials` in R:

    tr <- strsplit(d$flk_trials, ".", fixed = TRUE)
    trials <- do.call(rbind, Map(function(id, x) data.frame(
      PROLIFIC_PID = id, trial = seq_along(x),
      item = strtoi(substr(x, 1, 1), 16L), accuracy = as.integer(substr(x, 2, 2)),
      rt = as.integer(substring(x, 3))), d$PROLIFIC_PID, tr))
    trials$condition <- trials$item %/% 4 + 1   # items 0-3 cond 1, 4-7 cond 2, 8-11 cond 3, 12-15 cond 4

## Notes

- Set Prolific's device filter to desktop only: the task needs a mouse and a wide screen.
- If a participant closes the tab during the task, there is no task data for them (nothing is saved
  until the return). They will also not reach the completion code, so they show up as "returned" or
  "timed out" in Prolific.
- Tested in headless Chromium with a simulated participant: the returned summaries and the trial string
  match jsPsych's own trial data exactly.
- Cite Burgoyne et al. (2023), https://doi.org/10.1037/xge0001408, and Liceralde & Burgoyne (2023).
  Licence CC BY-NC-SA 4.0: keep LICENSE.txt and the attribution in flanker.js.
