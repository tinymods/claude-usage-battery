# claude-usage-battery

A Claude Code mod that shows your **plan usage limits** right above the prompt, as two 10-cell batteries:
the **5-hour limit** on the left and the **weekly limit** on the right, each with its reset time.

Claude Code 입력창 바로 위에 **플랜 사용량 한도**를 배터리 두 개로 보여주는 mod예요.
왼쪽은 **5시간 제한**, 오른쪽은 **주간 한도**이고, 각각 초기화 시각이 함께 나와요.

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

## Change the theme

In a terminal session: `/plugin configure usage-band`, or from a shell:

```bash
echo '{"theme":"apple"}' | claude plugin configure usage-band --values-stdin
```

Then run `/reload-plugins` (or restart Claude Code).

## License

MIT
