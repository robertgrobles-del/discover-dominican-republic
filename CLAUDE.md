# Claude Code con NVIDIA (gateway local)

Las reglas del proyecto están en `AGENTS.md`. Este archivo solo explica cómo arrancar Claude Code con el modelo de NVIDIA.

Archivos fuera del repo (nunca versionar): `~/.config/nvidia/agent.env` (claves `NVIDIA_API_KEY` y `ANTHROPIC_AUTH_TOKEN`, escritas a mano) y `~/.config/nvidia/litellm.yaml`.

## Arrancar (Git Bash, dos terminales)

Terminal 1, gateway:

```bash
set +x; set -a; . "$HOME/.config/nvidia/agent.env"; set +a
export PYTHONUTF8=1
litellm --config "$HOME/.config/nvidia/litellm.yaml" --port 4000
```

Esperar `Application startup complete`. Dejarla abierta.

Terminal 2, Claude Code:

```bash
set +x; set -a; . "$HOME/.config/nvidia/agent.env"; set +a
export ANTHROPIC_BASE_URL="http://localhost:4000"
export ANTHROPIC_MODEL="nvidia/nemotron-3.5-super-vl-120b-a12b"
claude
```

## Si falla

- `curl http://localhost:4000/health/liveliness` debe dar 200; si no, el gateway no está corriendo.
- Puerto 4000 ocupado: cerrar ese proceso por PID, no matar todos los de Python/Node.
- Nunca imprimir ni pegar las claves en el chat.

Detalle completo: `docs/CONFIG_NVIDIA_CLAUDE_CODE.md`.
