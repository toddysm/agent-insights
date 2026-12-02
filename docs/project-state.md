# Project state

Capability inventory as of 2026-11-09, with report dependencies, delivered scan/report
components and the #62 repair reconciled on 2026-11-18. This records project delivery status,
not session data or analysis results; unrelated rows are not re-audited by the handoff.

The merged baseline is main at `5adb0e2984ed62584502a5ca001d372c5e3e037c`.
The approved architecture and explicit execution breakdown are recorded as
lightweight revision 15 in
[#2](https://github.com/toddysm/agent-insights/issues/2), with experience
revision 2 in [#3](https://github.com/toddysm/agent-insights/issues/3).
The user approved the plan, runtime baseline and unattended review/merge scope
on 2026-10-30, followed by configurable Copilot-first analysis and disclosed
remote processing and the initial interpretation defaults. The Copilot runner
and its qualification shipped through [#26](https://github.com/toddysm/agent-insights/pull/26).
On 2026-11-02 the user approved the reader refinement in
[#10](https://github.com/toddysm/agent-insights/issues/10) and
[#11](https://github.com/toddysm/agent-insights/issues/11), including immediate
implementation after publication. On 2026-11-03 the user clarified that
**Copilot Agent Host is the intended everyday workflow** and authorized filing
the adjustment, then authorized source qualification in #30. The user subsequently
approved the shared read-only SQLite/multi-source direction, requested its
work items and authorized #33 implementation, now merged through
[#35](https://github.com/toddysm/agent-insights/pull/35).
After review exposed a source-side file-creation race, the user approved revising
the safety boundary. The user then approved the revision-12
[native guard design](https://github.com/toddysm/agent-insights/issues/33#issuecomment-6621343238);
revision 13 records the requested explicit work-item decomposition without
changing that architecture. The engine/interface foundation merged through
[#40](https://github.com/toddysm/agent-insights/pull/40) under specific user
authorization. Actual source enforcement for
[#36](https://github.com/toddysm/agent-insights/issues/36) and ESLint tooling
[#42](https://github.com/toddysm/agent-insights/issues/42) merged through
[#41](https://github.com/toddysm/agent-insights/pull/41), with explicit user
acceptance of the disclosed security risks. That is not completed security
remediation or a waiver for later work.
The bounded helper protocol in #37 merged through
[#43](https://github.com/toddysm/agent-insights/pull/43) on 2026-11-05 after
the user explicitly accepted its quota-blocked Codex review and manual
native-security limitation. That exception applies only to #43.
Artifact preparation #38 merged through
[#44](https://github.com/toddysm/agent-insights/pull/44) on 2026-11-05 after
the user authorized its normal merge. Both configured reviews and all eight
exact-head checks passed without a waiver, including packaged/installed
candidate qualification on all four native targets. Public binary distribution
remains separately gated by #39; the merge does not publish binaries. The superseded
Local-only plan is not restored by this approval. On 2026-11-06 the user
separately approved the extension-reader refinements and dependency-order start
in revision 14. This does not substitute extension telemetry for Agent Host evidence.
On 2026-11-09 the user confirmed #45's bounded-streaming scope and qualification
thresholds and authorized its isolated one-PR build with hosted CI/reviews and
tracking updates, recorded as revision 15. Merge, model calls and private-source
inspection are not authorized. Large synthetic scale results remain distinct
from real-capture compatibility.

Tracking currently uses GitHub issues and native sub-issues/dependencies.
GitHub Project access is unavailable; no board status is claimed.

## Implemented

No complete production session-analysis workflow has shipped.

| Capability | Feature slug | Tracking issue | PRD doc | Docs (arch/dev) | Docs (user) | Landed |
| ---------- | ------------ | -------------- | ------- | --------------- | ----------- | ------ |

Here and below, the template column `PRD doc` means product requirements document
or, for lightweight planning, the linked issue-backed design.

### Delivered foundations

These are supporting components, not a complete production analysis workflow.

| Component                                                    | Tracking                                                   | Landed evidence                                                                                                                                                                                            | Documentation                                                           |
| ------------------------------------------------------------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Rust SQLite source guard core                                | [#36](https://github.com/toddysm/agent-insights/issues/36) | [#41](https://github.com/toddysm/agent-insights/pull/41), merged 2026-11-04; native source-operation qualification                                                                                         | [Guard development](../native/sqlite-guard/README.md)                   |
| Type-aware JavaScript/TypeScript linting                     | [#42](https://github.com/toddysm/agent-insights/issues/42) | [#41](https://github.com/toddysm/agent-insights/pull/41), merged 2026-11-04; zero-warning validation and configuration tests                                                                               | [Development checks](../README.md)                                      |
| Bounded native helper protocol                               | [#37](https://github.com/toddysm/agent-insights/issues/37) | [#43](https://github.com/toddysm/agent-insights/pull/43), merged 2026-11-05; native process/lifetime qualification                                                                                         | [Helper protocol](../native/sqlite-guard/PROTOCOL.md)                   |
| Qualified native candidates and explicit offline preparation | [#38](https://github.com/toddysm/agent-insights/issues/38) | [#44](https://github.com/toddysm/agent-insights/pull/44), merged 2026-11-05; exact packaged/installed qualification on four targets, not a public release                                                  | [Artifact workflow and trust](../native/sqlite-guard/ARTIFACTS.md)      |
| Shared guarded source access, provenance and cleanup         | [#33](https://github.com/toddysm/agent-insights/issues/33) | [#35](https://github.com/toddysm/agent-insights/pull/35), merged 2026-11-05 as d0cabfcb7ce78d83a061138cd70b1cbaae47b648; all eight exact-head checks passed; scoped user disposition of review limitations | [Runtime source access](local-runtime.md#shared-file-and-sqlite-access) |

### Existing design artifact

| Artifact                                                                         | Evidence                                                                                                                | Documentation                                                              | Landed     |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------- |
| Locally viewable synthetic session-insights prototype; not a production analyzer | [Pull request #4](https://github.com/toddysm/agent-insights/pull/4), [prototype](../design/session-insights/index.html) | [Walkthrough and development checks](../design/session-insights/README.md) | 2026-10-29 |

The prototype demonstrates navigation, numeric summaries, evidence drill-down
and illustrative prompt coaching with fictional data. It does not read real
sessions or call a model. This revision-2 alignment removes the historical
editing controls and adds explicit synthetic refresh, source-unavailability
and analysis-lifecycle states. The revision-2 experience and activity/full-command
refinements were explicitly approved in
[#3](https://github.com/toddysm/agent-insights/issues/3) and merged through
[#57](https://github.com/toddysm/agent-insights/pull/57). It is not production reporting.
Prototype tests are not validation of production source readers or analysis.

## In progress

The runtime baseline is TypeScript, Node.js 24 and React on a loopback-only
server, with explicit source selection and manual refresh. The
[local interface](local-runtime.md) and
[evidence contracts](evidence-contracts.md) are implemented. The
[Copilot transport and analysis runner](copilot-analysis.md) implement consent,
in-memory execution, validated references, cancellation and separate usage.
Reader/report components have shipped; their integration, producer qualification
and interpretation definitions remain incomplete.
The Local-exporter foundation in
[#29](https://github.com/toddysm/agent-insights/pull/29) is merged, as are hook
classification #46 and optional tool IDs #47/#65. Explicit parent-chat
relationships #48 are implemented by [#66](https://github.com/toddysm/agent-insights/pull/66);
coverage refinement #49 is In progress in one user-authorized isolated hosted-CI
PR, without merge authorization. This reconciles only this reader workstream.
The fresh manual test retained execution records but remained partial; runtime
identity and full live compatibility are not established. Separate operation,
identifier, relationship and coverage tasks follow the reader foundation.
This is not Agent Host support. Existing conversation work
[#11](https://github.com/toddysm/agent-insights/issues/11) remains paused pending
separate authorization; no new dependency is added to the Agent Host readers.

| Capability                                                                                                                                                                 | Feature slug            | Tracking issue                                                                                                        | PRD doc                                                                   | Docs                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local, read-only analysis of Visual Studio Code Copilot Chat sessions: timing, tools, tokens, tasks/outcomes, steering, artifacts and prompt coaching with source evidence | vscode-session-analysis | [#2](https://github.com/toddysm/agent-insights/issues/2)                                                              | [Issue-backed design](https://github.com/toddysm/agent-insights/issues/2) | Capture prerequisites [#1](https://github.com/toddysm/agent-insights/issues/1) and final usage guide [#21](https://github.com/toddysm/agent-insights/issues/21) remain incomplete |
| Extension-export reader foundation and qualification                                                                                                                       | vscode-session-analysis | [#10](https://github.com/toddysm/agent-insights/issues/10) / [#29](https://github.com/toddysm/agent-insights/pull/29) | Approved refinement revision 14 in #2                                     | Format reader and CLI integration present; live compatibility remains partial. Follow-up classification/coverage fixes are not claimed implemented.                               |
| Explicit extension parent-chat relationships | vscode-session-analysis | [#48](https://github.com/toddysm/agent-insights/issues/48) | Implemented by [#66](https://github.com/toddysm/agent-insights/pull/66) on unchanged approved revision 15; user authorized merge after passing validation and review | [Relationship contracts](evidence-contracts.md#execution-reader-behavior), [direct versus associated reporting](local-runtime.md#read-the-session-report); synthetic coverage, not new private-source/live-producer qualification |
| Evidence-scoped coverage and diagnostics | vscode-session-analysis | [#49](https://github.com/toddysm/agent-insights/issues/49) | User-confirmed one-item build on unchanged revision 15, 2026-11-19; In progress; prerequisites #46/#47/#48 merged; no merge authorized | [Scoped evidence contracts](evidence-contracts.md#evidence-scoped-coverage), [report interpretation](local-runtime.md#read-the-session-report), [capture guidance](capture-setup.md); synthetic regression coverage, not private-capture/live-producer qualification |
| Bounded streaming of large JSONL exports and original-evidence pages | vscode-session-analysis | [#45](https://github.com/toddysm/agent-insights/issues/45) | Merged through [#53](https://github.com/toddysm/agent-insights/pull/53); approved streaming scope and thresholds, revision 15 in #2 | [Scan limits and usage](local-runtime.md#scan-large-jsonl-captures-in-place), [contracts](evidence-contracts.md#execution-reader-behavior); synthetic scale qualification is separate from private-capture/live-producer qualification |
| Whole-admitted-session reports from scanned JSONL sessions | vscode-session-analysis | [#62](https://github.com/toddysm/agent-insights/issues/62) | Merged through [#63](https://github.com/toddysm/agent-insights/pull/63) as `9e3c989`; supporting component, not a complete workflow | [Report usage and budgets](local-runtime.md#scan-large-jsonl-captures-in-place), [bounded report/metric contracts](evidence-contracts.md#execution-reader-behavior); no private-capture smoke test or live-producer certification claimed |
| Actionable recovery from oversized source reads | vscode-session-analysis | [#61](https://github.com/toddysm/agent-insights/issues/61) | User-authorized isolated hosted-CI repair, 2026-11-18; In progress, not merged; builds on merged #62 without changing the approved architecture | [Size-aware entry, explicit recovery and troubleshooting](local-runtime.md#scan-large-jsonl-captures-in-place); synthetic browser coverage, not private-capture or live-producer qualification |
| Qualified Agent Host conversation backend reader | vscode-session-analysis | [#31](https://github.com/toddysm/agent-insights/issues/31) | Separately authorized 2026-11-16 build on the unchanged revision-15 design | [Native conversation contracts](evidence-contracts.md#agent-host-conversation-reader) and [explicit selection](local-runtime.md#read-a-qualified-native-conversation); production registration gated pending a compatible, separately qualified helper release; synthetic validation, no private-source or full-workflow qualification |
| Qualified Agent Host execution backend reader | vscode-session-analysis | [#32](https://github.com/toddysm/agent-insights/issues/32) | Separately authorized 2026-11-16 one-PR build; hosted CI/reviews, no merge or helper publication | [Execution contracts](evidence-contracts.md#agent-host-execution-reader) and [availability](local-runtime.md#agent-host-execution-availability); native lifecycles/non-additive usage, registered but explicitly unavailable pending a compatible qualified helper release; synthetic tests, not integrated producer qualification |
| Pure recorded timing, tool and token metrics | vscode-session-analysis | [#13](https://github.com/toddysm/agent-insights/issues/13) | Merged through [#58](https://github.com/toddysm/agent-insights/pull/58) as `60d9610`; supporting component, not a complete workflow | [Calculation rules](evidence-contracts.md#recorded-metrics-calculator); synthetic arithmetic/contract/native-reader integration checks; no live-producer qualification |
| Explicit-root Agent Host session discovery and source correlation | vscode-session-analysis | [#12](https://github.com/toddysm/agent-insights/issues/12) | Merged through [#59](https://github.com/toddysm/agent-insights/pull/59) as `80af0ae`; supporting component, not a complete workflow | [Discovery controls and limits](local-runtime.md#discover-agent-host-sessions), [correlation contracts](evidence-contracts.md#agent-host-discovery-and-combined-reads); production availability still gated on a separately qualified compatible helper release |
| Unified configured-access and session-discovery experience | vscode-session-analysis | [#71](https://github.com/toddysm/agent-insights/issues/71), under UI tracker [#78](https://github.com/toddysm/agent-insights/issues/78) | User-approved issue-backed design revision 1, 2026-11-23; implementation tracked in [#87](https://github.com/toddysm/agent-insights/pull/87), merge authorized after resolved review and green hosted checks | [Unified location checks and discovery](local-runtime.md#discover-agent-host-sessions); startup access, explicit searches and qualified-reader gates unchanged |
| Explicit UI-provided file/folder access and optional confined selection | vscode-session-analysis | [#72](https://github.com/toddysm/agent-insights/issues/72), under UI tracker [#78](https://github.com/toddysm/agent-insights/issues/78) | Implementation [#88](https://github.com/toddysm/agent-insights/pull/88) on user-approved item-specific revision 1, 2026-11-23; hosted CI/reviews; final review and merge authorized | [Current-run UI locations](local-runtime.md#source-selection-and-limits), [admission contract](evidence-contracts.md#agent-host-discovery-and-combined-reads); explicitly adds runtime grants without a restart, preserving read-only containment, budgets and qualified-reader gates; synthetic validation only |
| Harness-aware source choices without storage roles | vscode-session-analysis | [#73](https://github.com/toddysm/agent-insights/issues/73), under UI tracker [#78](https://github.com/toddysm/agent-insights/issues/78) | User-approved item-specific revision 1, 2026-11-24; In progress; one isolated PR with hosted CI/reviews; no merge authorized | [Harness-specific source guidance](local-runtime.md#discover-agent-host-sessions), [recognition and correlation boundaries](evidence-contracts.md#agent-host-discovery-and-combined-reads); preserves assistant/harness choices, explicit access and qualified-reader gates; synthetic qualification only |
| Compact, accessible search-location cards | vscode-session-analysis | [#74](https://github.com/toddysm/agent-insights/issues/74), under UI tracker [#78](https://github.com/toddysm/agent-insights/issues/78) | User-approved interactive proposal and item-specific revision 1, 2026-11-24; implementation [#90](https://github.com/toddysm/agent-insights/pull/90); user authorized review fixes, fix-SHA replies/resolution and merge after current-head local validation on 2026-11-25, with `[skip ci]`; automatic hosted review is separate from local approval | [Disclosure, add/remove and recovery](local-runtime.md#discover-agent-host-sessions); server-native path guidance, explicit source access, manual discovery and qualified-reader gates preserved; synthetic UI coverage, not private-capture qualification |
| Session-first scan results and reconciled report coverage | vscode-session-analysis | [#75](https://github.com/toddysm/agent-insights/issues/75), under UI tracker [#78](https://github.com/toddysm/agent-insights/issues/78) | User-approved item-specific [design revision 1](https://github.com/toddysm/agent-insights/issues/91), 2026-11-25; implementation [#92](https://github.com/toddysm/agent-insights/pull/92); user authorized review fixes, fix-SHA replies/resolution and merge after green validation on 2026-12-02 | [Scan/report count interpretation](local-runtime.md#scan-large-jsonl-captures-in-place), [generation and physical accounting](evidence-contracts.md#execution-reader-behavior); #76 capture diagnosis and #77 activity exploration remain separate; final workflow documentation remains #21 |
| Real read-only session report and exact evidence drill-down | vscode-session-analysis | [#14](https://github.com/toddysm/agent-insights/issues/14) | Delivered through [#60](https://github.com/toddysm/agent-insights/pull/60) under explicit 2026-11-18 merge authorization; supporting component, not a complete workflow | [Report usage](local-runtime.md#read-the-session-report), [transport/provenance](evidence-contracts.md#read-generations-and-provenance); synthetic/native reader validation distinct from live-producer qualification; helper gates unchanged |

At #35 head `7ef06a70cd1884e3a050f3aba2eef834a93955de`, 91 local
unit/integration/startup tests, six Chromium cases and all four hosted checks
passed. Copilot's initial cleanup-overlap finding was fixed, but its fresh
review found a producer-shutdown race that can recreate write-ahead-log (WAL)
and shared-memory (SHM) files, plus unreadable-WAL error misclassification.
Synthetic probes confirmed that Node read-only/query-only settings and Node
filesystem permission mode do not enforce the no-create guarantee.
Those historical passing checks did not qualify the then-missing native guard.
The guard core, helper protocol and artifact preparation landed in #41/#43/#44;
#35 then replaced the unsafe Node SQLite path and merged its qualified runtime
integration. Its final merge had explicit user acceptance of the disclosed
Codex quota/lifecycle-review limitations; that exception does not transfer to #29.
The historical #35 review lacked Codex quota; that is not a permanent global
review status. Both configured reviewers completed for #40/#41; #43 merged with
its own explicit user exception after green checks and resolved feedback.
No prior quota or security-risk exception carried over to #44; it merged with
both current-head reviews complete and all checks passing.

The user subsequently reviewed #41 and explicitly requested including tooling
item [#42](https://github.com/toddysm/agent-insights/issues/42) in that same pull
request. Its type-aware ESLint configuration, configuration tests and zero-warning
application validation are merged through #41. Actionable findings were
corrected; narrow documented exceptions preserve intentional async and cleanup
contracts rather than introducing a debt baseline. The native review fixes
release idle rollback-mode read locks and distinguish journal presence from
required recovery, while preserving WAL snapshots.

## Planned

| Capability                                                                 | Feature slug            | Tracking issue                                                                                                                                                                                                                                    | PRD doc                                                                               | Documentation status                                                                                                                                                                               |
| -------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publish qualified native artifacts                                         | vscode-session-analysis | [#39](https://github.com/toddysm/agent-insights/issues/39)                                                                                                                                                                                        | Follows #38 and #33; separately gated on release approval                             | Real end-user installation verification; required before complete delivery #20                                                                                                                     |
| Explicit hook and unclassified-operation handling                          | vscode-session-analysis | [#46](https://github.com/toddysm/agent-insights/issues/46)                                                                                                                                                                                        | Depends on #10; own event kind and contract/consumer updates                          | Synthetic mapping/accounting regressions and related format docs                                                                                                                                   |
| Optional tool-ID semantics                                                 | vscode-session-analysis | [#47](https://github.com/toddysm/agent-insights/issues/47)                                                                                                                                                                                        | Depends on #10; independent of #46                                                    | Empty/absent versus malformed tests and diagnostic docs                                                                                                                                            |
| Explicit parent-chat relationships                                         | vscode-session-analysis | [#48](https://github.com/toddysm/agent-insights/issues/48)                                                                                                                                                                                        | Depends on #10; preserve own versus parent identity                                   | Relationship/provenance/accounting tests and docs                                                                                                                                                  |

These are required adjustments to the existing feature, not optional future
harness support. The guard core, helper protocol and candidate preparation are
merged, including runtime integration; public artifact distribution and Agent Host
readers remain unfinished.

Revision 13 established 24 native children and 38 immediate dependency links,
verified without cycles. The user's later #42 tooling addition brings the
tracker to 25 children without adding native prerequisite edges. The execution
order remains #36 -> #37 -> #38 -> #33 ->
#39 -> complete delivery #20. Existing #1/#21 remain the documentation items.
The user reactivated #10/#29 and approved #46/#47/#48, then #49 for the
extension-export refinement; #45 remains separate. These add no dependency
from the Agent Host readers to the unmerged extension reader.
Local conversation #11 remains paused; #12/#14 no longer
depend on them. #33 follows the existing runtime and precedes #31/#32.
The detailed acceptance criteria and dependency order live in those issues.

The earlier #10/#11 plan targets the OpenTelemetry extension export and saved
chat v3/mutation sources. These are not assumed to be Agent Host evidence.
Qualification #30 records native source/version/identity findings and a selected
source check. Optional per-call capture/routing remains unqualified and is now
tracked separately in [#34](https://github.com/toddysm/agent-insights/issues/34),
not a blocker of the native baseline. #30's planning handoff precedes the
new execution/conversation readers and final capture instructions. Existing
discovery #12 and reporting #14 now require both Agent Host readers; delivery #20
must verify the actual Agent Host path with producer-generated evidence.

On 2026-11-16 the user authorized a new owner and separate worktree to finish
#30's qualification/documentation handoff with normal hosted CI/reviews. The
[source/setup findings](local-runtime.md#agent-host-qualification-handoff) and
[native mapping boundaries](evidence-contracts.md#agent-host-native-evidence-handoff)
are now recorded in the existing developer documentation. The approved parent
revision-15 design digest and #30's marked source design are unchanged.
This is not reader implementation, final capture/usage documentation, new
private-source or telemetry qualification, or merge authorization. Merging this
handoff completes qualification only; #31/#32 still need their own authorized
builds, and #1/#21 still need their final documentation.

The user subsequently authorized #31's isolated implementation, tracking and one
PR with hosted CI/reviews, without merge, private-capture access or model calls.
Its backend implementation is listed In progress above; source discovery,
execution accounting, report UI and integrated delivery remain separate work.
After reviewing #54, the user authorized addressing its threads and normal merge
after hosted gates pass, explicitly choosing to keep production registration
disabled until a compatible native-helper release is separately qualified.
The existing `native-helper-v0.1.0` pin lacks this reader's required guarded JSON
and literal-prefix predicates; a prepared development candidate does not enable it.

Harness identity is separate from Ask/Agent mode, local execution location and
the Copilot CLI analysis executor. Do not require switching to Local or bypassing
managed sandbox/permission policy to satisfy the primary workflow.

Static inspection in #30 identifies existing native event history plus
harness-owned catalog/session databases as the proposed baseline, with optional
Agent Host telemetry for detailed per-call evidence. Host telemetry uses
`chat.agentHost.otel.*`; personal changes require a full application restart.
Reading existing harness databases is not an application-owned session store.
Shared access [#33](https://github.com/toddysm/agent-insights/issues/33) owns
bounded queries/cancellation, transient read generations and row/file provenance,
not source-specific accounting. Its integrated native helper uses a pinned SQLite
engine, a virtual file system (VFS) policy and audited operating-system call
guards, including internal SHM operations. It preserves SQLite locking and
permits only existing-file access and bounded existing-SHM coordination.
Missing or unqualified enforcement disables SQLite explicitly, with no
unguarded or copied-database fallback. Existing file-only behavior remains.
Rust/C tooling is required for native development; verified per-platform
artifacts remain delivery work. Development tooling is not a shipped end-user
installation path. The initial native qualification targets
are macOS arm64/x64, Linux x64 and Windows x64; support is not claimed before
native tests pass. Binary publication needs separate authorization.
Eighteen static schema/source assertions passed.
A separately authorized inspection then verified one harmless native Agent Host
exchange and its exact catalog/turn-usage linkage. Only sanitized findings are
published; no capture content, identifiers or raw usage values are stored here.
Native history, database main files and write-ahead logs were unchanged; existing
SQLite shared-memory sidecars changed, so byte-for-byte sidecar immutability is
not claimed. No source replicas, model requests or settings changes were made.
This is not a production-reader, optional-telemetry or all-version qualification.

Harness-owned data is the sole evidence authority. The approved initial scope
reads sources in place and analyzes them transiently in memory. It excludes an
application-owned session database, persistent raw/normalized replicas, saved
analysis history, archives, synchronization, manual corrections and independent
live artifact-verification inputs.

The runtime/source workflow decision in
[#6](https://github.com/toddysm/agent-insights/issues/6) is approved.
The provider/data portion of
[#7](https://github.com/toddysm/agent-insights/issues/7) now approves Copilot first
and remote processing with explicit user awareness. The user also approved its
initial completion/rubric rules. Model execution requires a qualified installed
runtime, an application-owned interpretation definition and acknowledged user action;
source selection/refresh does not transmit content. GitHub-hosted validation
remains the selected testing mode.

## Deferred / Won't do

| Capability                                                           | Feature slug            | Tracking issue                                             | Reason                                                                                                                                                  |
| -------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Manual corrections to inferred session interpretations               | vscode-session-analysis | [#5](https://github.com/toddysm/agent-insights/issues/5)   | Deferred standalone idea, not a required child or dependency of the initial read-only feature; no future correction design is approved                  |
| Local saved-chat conversation formats                                | vscode-session-analysis | [#11](https://github.com/toddysm/agent-insights/issues/11) | Open supplemental work, not the primary Agent Host conversation reader or a required blocker                                                            |
| VS Code Agent Debug Log execution adapter qualification              | vscode-session-analysis | [#27](https://github.com/toddysm/agent-insights/issues/27) | A particular export adapter is deferred, not Agent Host support. #30 must revisit this deferral if the adapter is needed for the qualified primary path |
| Optional Agent Host per-call telemetry and effective capture routing | vscode-session-analysis | [#34](https://github.com/toddysm/agent-insights/issues/34) | Unverified follow-up, not passed or required for native history/retained turn-usage analysis; new capture activity requires specific authorization      |

## Known gaps & debt

| Gap                                                                                                                 | Evidence and next work                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Native foundations and runtime integration are merged; public distribution and Agent Host readers remain incomplete | #41 completed #36/#42, #43 completed #37, #44 completed #38 and [#35](https://github.com/toddysm/agent-insights/pull/35) completed #33. Release #39 needs separate permission. Source qualification and Agent Host readers remain separate; optional telemetry remains #34. #10/#29 resumes as the dependency for the approved extension-reader refinements #46-#49, not as Agent Host support. |
| Approved prototype is not production source-reader qualification | [#3](https://github.com/toddysm/agent-insights/issues/3) is closed after explicit revision-2 approval and [#57](https://github.com/toddysm/agent-insights/pull/57). Its synthetic walkthrough does not qualify production readers or reporting. |
| Conversation readers, reports and interpretation definitions remain incomplete                                      | The execution reader and transport are available; missing consumers are reported explicitly. Delivery remains In progress under [#2](https://github.com/toddysm/agent-insights/issues/2)                                                                                                                                                                                                        |
| End-user capture and usage documentation is not complete                                                            | The [capture setup guide](capture-setup.md) documents the Agent Host-first baseline, optional exports and verification limits. [#1](https://github.com/toddysm/agent-insights/issues/1) still needs authorized tool-bearing/two-project capture acceptance; [#21](https://github.com/toddysm/agent-insights/issues/21) owns the broader usage guide. Production native-reader gates and integrated verification remain incomplete. |
