# Where stats come from

A map of the systems that compute the numbers the platform shows, exports or
sends. Read it before adding a number.

**Rule: a new number goes into an existing system.** Pick the system below
whose consumers match yours. If none fits, discuss it with the team before
building a new one.

## Main systems

| System | Where | Owns |
| --- | --- | --- |
| Analytics views and query engine | `engines/commercial/analytics`: `analytics_fact_*` and `analytics_dimension_*` views, `Analytics::MultipleQueries` | Data behind the report builder's analytics queries and `ParticipantsService` counts. Internal only: there is no HTTP endpoint. |
| Report builder graph data units | `engines/commercial/report_builder`: `ReportBuilder::QueryRepository` and `Queries::*` | Every report widget and admin dashboard card, by name. Published phase reports store a snapshot per widget. |
| Reporting views | `engines/commercial/analytics`: `reporting_*` views and `Analytics::Reporting::*` models; `engines/commercial/mcp_server` | SQL that the MCP tools and the AI report composer write. Only the views in the sandbox's allowlist can be read. |
| Custom block snapshots | `engines/commercial/content_builder`: `QuerySnapshot` | Results of AI-written report blocks, frozen per layout. |
| Counter caches | Model columns such as `ideas_count`, `comments_count`, `likes_count` | Counts in serializers, the public API, MCP, exports and webhooks. |
| Voting counters | `Basket.update_counts`, `lib/voting_method` | Votes and picks per input and phase. |
| `ParticipantsService` | `app/services/participants_service.rb` | Project and folder `participants_count`, participant lists for emails and the admin API. |
| Phase insights | `app/services/insights/*_phase_insights_service.rb` | The project Insights tab: visitors, participants, participation rate, demographics. |
| Visits | `Insights::VisitsService` (reads impact tracking sessions and pageviews) | Visitor numbers in report widgets, phase insights and the public API. |
| `/stats` endpoints | `WebApi::V1::StatsController` and the `user_custom_fields` stats controllers | Dashboard by-project, by-topic and users charts, and representativeness. |
| Survey and poll results | `app/services/surveys`, the `polls` engine | Form results, survey widgets, community monitor. |
| Common Ground results | `app/services/common_ground` | Agreement and consensus numbers. |
| Filter counts | `app/services/facets` | Counts next to filters in the input manager and public sidebars. |

Smaller ones: `AvatarsService`, seat counts, campaign delivery stats, digest
email numbers, the moderation count, smart group membership counts and the
exports in `app/services/export`.

## What "participant" means

Several definitions exist on purpose. Use the one of the system you add to,
and don't make them agree.

- **Analytics views** (`analytics_fact_participations`): one id per person
  behind a participation: the user id, else the anonymous author hash, else
  the id of the item. Anonymous participants count. `ParticipantsService`
  counts project and folder participants this way.
- **`ParticipantsService` lists** (`projects_participants` and similar):
  users who took part. Only registered users are found.
- **Phase insights**: the same id rule as the analytics views, computed in
  Ruby per phase.
- **Reporting views** (`reporting_contributions`, `reporting_participants`):
  their own SQL, for the MCP tools and AI-written reports.

## Admins and moderators

`StatisticsRoleExclusion` holds the setting that leaves admins and moderators
out of stats. Not every system applies it; check the one you add to.
