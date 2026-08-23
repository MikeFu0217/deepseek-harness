# Agent Note: Restore the interactive terminal TUI as the dsh default

Status: implemented

English | [中文](2026-08-16-restore-interactive-terminal-tui-as-dsh-default.zh.md)

## Problem

The [TUI removal decision](../simplification/2026-08-04-remove-tui-package.md) deleted `@deepseek-ai/dsh-tui` because the terminal front door had no shipped composition: the implicit `dsh` terminal application was gone, so the package advertised an interface nothing exercised. Its reintroduction condition was explicit — a named product or deployment, an explicit package boundary, a concrete interaction provider, and assembled lifecycle and transcript acceptance. Meanwhile `dsh` shipped only `web` (browser) and `headless` (one-shot) surfaces, and `dsh` with no arguments errored. Users asked for a pi-style interactive terminal chat that shares its sessions with the web surface.

## Decision

**`dsh-tui` returns as the `dsh` default surface, composed by a new `@deepseek-ai/dsh-tui-app` bundle over `dsh-base`.** A bare `dsh` boots the `tui` profile; `dsh web` and `dsh --profile headless` are unchanged. The bundle adds the `tui-startup` command-line provider (`--resume <sessionId>`), the pi-tui chat front end, the derived session-query index, the session-title projection cache, and the inline ask-user tool. Session persistence stays on the base row (`$DSH_HOME/sessions`), so the TUI and web read and write the same corpus — a session started in one is resumable in the other.

The restored package is the historical pi-tui front door adapted to the current API: `installModelSelection` replaces the removed `installAgentLlmTarget`; `userQuestions` replaces `userInteraction`; the `agent/pre-step` waterfall and `agent/inbox/*` payload events replace the removed `agent/prompt-submit`; `compaction/start`/`compaction/end` replace `compact/start`/`compact/end`; the deleted `steering/message` event folds into `user/message`; and the `turn/end` error reason carries a structured `LlmFailure`. The `@earendil-works/pi-tui@0.80.7` patch is restored for the editor prompt and frame APIs the TUI needs.

## Alternatives considered

**Keep `dsh` argument-less as an error and add a `dsh tui` subcommand.** Rejected: the ask was a default interactive surface, and the historical default-TUI behavior is what users remembered.

**Build a fresh minimal TUI instead of restoring the historical package.** Rejected: the historical front door already met the "concrete interaction provider" bar with markdown, diffs, dialogs, `/resume`, token accounting, and terminal-state snapshots; a rewrite would discard that accepted surface.

**Route the TUI through the SDK out-of-process.** Rejected: the ask was an in-process product surface sharing the web corpus, not a separate runtime.

## Consequences

`dsh` (bare) starts a full-screen pi-tui chat; `dsh --resume <id>` resumes a persisted session; `dsh web` and headless remain. The TUI and web share `$DSH_HOME/sessions`, so sessions cross surfaces. The [TUI removal decision](../simplification/2026-08-04-remove-tui-package.md) is superseded for the terminal front door: the named deployment, package boundary, interaction provider, and assembled smoke (keyless tui-profile boot + startup provider tests) are now present. The removed package's historical notes stay archived and frozen, and are not authority for the restored surface. `pi-tui` returns as a patched dependency; the patch is vendored in `patches/` per the vendoring policy.
