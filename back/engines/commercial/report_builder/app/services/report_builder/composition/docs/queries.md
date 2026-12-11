# Query patterns over the reporting views

The views and their columns are in the prompt under "The reporting views"; this is how
they are usually put together. Every query is one SELECT, over the views named
unqualified, with no `now()` and no parameter: it is stored with the chart and re-run on
every refresh, so it must always ask about the same dates. Aggregate in SQL and alias
every column to the key the chart reads. At most 1000 rows come back, and a chart wants tens.

Scope to the project: `WHERE project_id = '<the project id from the context>'`. The id is
a literal in the query, not a config value — config cannot change what a chart reads.

## Who took part, and how much

Participants are people, contributions are things they did. Count people with
`COUNT(DISTINCT participant_id)`; `participant_id` is filled in for anonymous
contributions too, so it never undercounts.

```sql
SELECT type AS label, COUNT(*) AS count
FROM reporting_contributions
WHERE project_id = '...'
GROUP BY type
ORDER BY count DESC
```

```sql
SELECT COUNT(DISTINCT participant_id) AS participants, COUNT(*) AS contributions
FROM reporting_contributions
WHERE project_id = '...'
```

## Over time

Truncate in SQL and format the label in SQL, so the axis needs no formatter in the
block. Order by the real date, not the label.

```sql
SELECT to_char(date_trunc('month', contributed_at), 'YYYY-MM') AS month,
       COUNT(DISTINCT participant_id) AS participants
FROM reporting_contributions
WHERE project_id = '...'
GROUP BY date_trunc('month', contributed_at)
ORDER BY date_trunc('month', contributed_at)
```

Use `week` for a project shorter than three months, `month` otherwise. A series with one
point is a number, not a chart. Label a month with `YYYY-MM` and a week with the date it
starts on, `to_char(date_trunc('week', contributed_at), 'YYYY-MM-DD')`, so the axis always
shows the year. `Mon` writes English month names whatever the report's locale, and a month
name is reader-visible text like any other, so if you want one it belongs in messages, read
with msg() from a tickFormatter.

A period with nothing in it has no row, and a chart that skips it hides the gap. When the
series has empty weeks or months inside it, fill them with `generate_series` between two
written-out dates and a LEFT JOIN, so they show as zero.

## Per phase

`phase_id` on a contribution is the phase it belongs to. Join `reporting_phases` for the
title and the order; the phase ids and titles are also listed in the project context, so a
short list can be written as a CASE on `phase_id` without the join.

```sql
SELECT p.title AS label, COUNT(DISTINCT c.participant_id) AS participants
FROM reporting_contributions c
JOIN reporting_phases p ON p.id = c.phase_id
WHERE c.project_id = '...'
GROUP BY p.id, p.title, p.start_at
ORDER BY p.start_at
```

## What people chose or answered

Votes and survey answers each have their own view. A survey answer row is one input's
answer to one question: for a select question `value_label` holds the option as people
saw it (`value_text` is its key); `value_text` and `value_numeric` hold a free answer;
and `input_id` is the input it belongs to, which is how
it is scoped to a project. The question ids are in the project context.

Look before you filter. Run `SELECT DISTINCT value_text, value_label` for the question
first, and write a filter only with values you saw there: an option's key is not its
label ('agree_i3g', not 'agree'), and a label can hold a curly apostrophe where you would
type a straight one. A filter on a value that is not in the data draws a chart of zeros.

Group by the key and show the label, so two options whose labels read the same stay two
bars. A share is a share of the people who answered the question, counted once each:

```sql
SELECT a.value_label AS label,
       COUNT(DISTINCT a.input_id) AS count,
       ROUND(100.0 * COUNT(DISTINCT a.input_id) / MAX(t.respondents), 0) AS share,
       MAX(t.respondents) AS respondents
FROM reporting_input_question_answers a
JOIN reporting_inputs i ON i.id = a.input_id
CROSS JOIN (
  SELECT COUNT(DISTINCT a2.input_id) AS respondents
  FROM reporting_input_question_answers a2
  JOIN reporting_inputs i2 ON i2.id = a2.input_id
  WHERE i2.project_id = '...' AND a2.question_id = '...'
) t
WHERE i.project_id = '...' AND a.question_id = '...'
GROUP BY a.value_text, a.value_label
ORDER BY count DESC
```

This is right for both kinds of question. Where one person picks one option the shares
add up to 100. Where a person can pick several (the project context says which questions
those are) there is one row per picked option, so the counts add up to more than the
number of respondents and the shares to more than 100: say so in the caption, and never
divide by the total number of picks. Return `respondents` with the rows and read the
base from it in the caption and the text, rather than counting it a second time.

Keep the top ten for a bar chart with a readable axis. When the list is longer, say how
many there are in all, and do not cut through a tie: keep every option that has the same
count as the tenth.

Column names above are the common ones; the schema section of the prompt is the
authority when they differ.

For an ordered scale (1 to 5, agree to disagree) do not order by count: `ORDER BY` the
scale value, and keep every step even when its count is zero. The project context gives
each scale's length; `value_label` holds the label a point carries, and most points carry
none. Show a point without a label as its number, never with a label of your own.

For a ranking question `value_numeric` is the rank a person gave an option, and 1 is the
best. An average rank makes the least wanted option the longest bar, so chart how many
people ranked each option first instead, and give the average in the label:

```sql
SELECT a.value_label AS label,
       COUNT(*) FILTER (WHERE a.value_numeric = 1) AS ranked_first,
       ROUND(AVG(a.value_numeric), 1) AS average_rank
FROM reporting_input_question_answers a
JOIN reporting_inputs i ON i.id = a.input_id
WHERE i.project_id = '...' AND a.question_id = '...'
GROUP BY a.value_text, a.value_label
ORDER BY ranked_first DESC, average_rank
```

## One number in the text and in the chart

A figure the report states and a chart shows comes from one query. Decide what is
counted before writing either: for a vote, the votes cast, the people who voted and the
ideas voted on are three numbers, and a key figure labelled "votes" next to a chart of
votes must be the sum of that chart's bars. When in doubt, add the total to the chart's
own query (`SUM(count) OVER () AS total`) and read it from there.

## What the organisation published

Official replies to ideas are in `reporting_official_feedbacks`, one row per reply, with
the reply text as HTML. Read them before writing about how the organisation responded:

```sql
SELECT i.title, regexp_replace(f.body, '<[^>]+>', ' ', 'g') AS reply, f.created_at
FROM reporting_official_feedbacks f
JOIN reporting_inputs i ON i.id = f.input_id
WHERE i.project_id = '...'
ORDER BY f.created_at
LIMIT 15 OFFSET 0
```

A query shows its first rows only, so page through with OFFSET when there are more
replies than that. Phase descriptions and events are in the project context.

## Visitors

Sessions and pageviews are visits, not people. A visitor count is `COUNT(DISTINCT ...)`
over sessions; a traffic source breakdown groups sessions by the host of their
`referrer` (`substring(referrer from '^https?://([^/]+)')`), a NULL referrer being a
direct visit.

## Against the rest of the platform

The other views hold this project's rows only. `reporting_platform_baselines` is the one
place to compare from: one row per metric, with the median, mean and quartiles across the
platform's projects, and no project id to filter on. Pick the row with `WHERE metric = ...`
(the metrics are listed in the view's description) and put the project's own figure
beside it. The baselines cover all time, so compare them with the project's total, not
with one phase's.

```sql
SELECT
  (SELECT COUNT(DISTINCT participant_id)
   FROM reporting_contributions
   WHERE project_id = '...') AS project,
  b.median AS platform_median,
  b.p25 AS platform_p25,
  b.p75 AS platform_p75
FROM reporting_platform_baselines b
WHERE b.metric = 'participants_per_project'
```

A metric has no row on a platform with fewer than five projects behind it, so this can
come back empty; then there is no comparison to show.

## When a query returns nothing

An empty result is a chart that draws nothing, and the check will say so. Before
authoring, run the query with run_reporting_sql_query and look at the rows. If a section
has no data behind it, leave the section out rather than chart an empty frame.
