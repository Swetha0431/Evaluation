# Rolewise development shortcuts
function rolewise-cd { builtin cd -- "$HOME/Desktop/Evaluation" }
function rolewise-cli {
  local -a binaries
  binaries=("$HOME"/.vscode/extensions/openai.chatgpt-*/bin/macos-aarch64/codex(Nom))
  if (( ${#binaries} )); then
    "${binaries[1]}" --no-daemon "$@"
  elif (( $+commands[codex] )); then
    command codex --no-daemon "$@"
  else
    print -u2 'Codex CLI unavailable. Check the VS Code Codex extension.'
    return 127
  fi
}
if (( ! $+commands[codex] )); then
  function codex { rolewise-cli "$@" }
fi
function rolewise { rolewise-cd && rolewise-cli resume "${ROLEWISE_SESSION_ID:?Set ROLEWISE_SESSION_ID}" }
function rolewise-last { rolewise-cd && rolewise-cli resume --last }
function rolewise-new { rolewise-cd && rolewise-cli }
function rolewise-service { (rolewise-cd && .venv/bin/python -m scripts.services "$@") }
function rolewise-start { rolewise-service start }
function rolewise-stop { rolewise-service stop }
function rolewise-status { rolewise-service status }
function rolewise-config { rolewise-service config }
