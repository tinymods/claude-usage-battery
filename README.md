# Claude Usage Battery

### See your Claude Code usage limits at a glance

**Claude Usage Battery** (`usage-band`) is a Claude Code plugin that shows your **Claude plan usage limits**
right above the prompt, as two 10-cell batteries: the **5-hour limit** on the left and the **weekly limit**
on the right, each with its reset time. No more opening settings to check how much Claude usage you have left.

**클로드 사용량 배터리**는 Claude Code 입력창 바로 위에 **클로드 플랜 사용량 한도**를 배터리 두 개로 보여주는 플러그인이에요.
왼쪽은 **5시간 제한**, 오른쪽은 **주간 한도**이고, 각각 초기화 시각이 함께 나와요.
설정 화면을 열지 않아도 클로드 사용량과 남은 한도를 바로 확인할 수 있어요.

![Color themes](docs/themes.png)

## Features

- One battery cell = 10% of the limit used.
- Cell color follows how much you've used: 1–20% green, 21–50% blue, 51–70% orange, 71–100% red.
- Five color themes, each with its own light and dark colors: `claude` (default), `apple`, `muted`, `earth`, `signal`.
- Reads the same rate-limit figures the Claude Code status line uses, so it matches claude.ai's own usage card.
- New sessions show the last known reading right away, then update after each response.

Works with a Claude subscription (Pro / Max). On an API key there are no plan limits, so nothing is shown.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install usage-band --marketplace tinymods/claude-usage-battery
```

Answer `y` to add the marketplace, then pick a scope (user scope shows it in every session), then pick a theme.

From a shell:

```bash
claude plugin install usage-band --marketplace tinymods/claude-usage-battery
```

In the Claude desktop app: click **+** next to the prompt box → **Plugins** → **Add marketplace** with `tinymods/claude-usage-battery` → **Add plugin**.

## Update

Plugins installed from GitHub don't update on `/reload-plugins` alone. Pull the new version first:

```bash
claude plugin marketplace update usage-band
claude plugin update usage-band@usage-band
```

Then restart Claude Code (or run `/reload-plugins`).

## Change the theme

In a terminal session: `/plugin configure usage-band`, or from a shell:

```bash
echo '{"theme":"apple"}' | claude plugin configure usage-band --values-stdin
```

Then run `/reload-plugins` (or restart Claude Code).

## Keywords

Claude Code usage, Claude usage limit, Claude 5-hour limit, Claude weekly limit, Claude Pro / Max usage tracker,
Claude Code plugin, Claude Code status bar, rate limit monitor ·
클로드 사용량, 클로드 사용량 확인, 클로드 한도, 클로드 코드 플러그인, 클로드 5시간 제한, 클로드 주간 한도

## License

MIT

<sub>Unofficial · not affiliated with Anthropic</sub>
