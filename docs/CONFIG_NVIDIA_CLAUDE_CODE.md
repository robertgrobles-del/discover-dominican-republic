# Claude Code con el endpoint de NVIDIA

Modelo: `nvidia/nemotron-3.5-super-vl-120b-a12b` · Endpoint: `https://integrate.api.nvidia.com/v1`

> Las claves **nunca** van en este documento, en el repositorio ni en el chat. Se escriben a mano en un archivo local fuera del repo.

## 1. Archivo secreto (lo rellenas tú)

En Git Bash:

```bash
mkdir -p "$HOME/.config/nvidia"
touch "$HOME/.config/nvidia/agent.env"
chmod 600 "$HOME/.config/nvidia/agent.env"
```

Abre `~/.config/nvidia/agent.env` en tu editor y deja **una sola** entrada de cada una:

```dotenv
NVIDIA_API_KEY='<TU_CLAVE_NVIDIA>'
ANTHROPIC_AUTH_TOKEN='<CLAVE_QUE_TU_ELIGES_PARA_EL_GATEWAY>'
```

- Clave de NVIDIA: https://build.nvidia.com/settings/api-keys
- `ANTHROPIC_AUTH_TOKEN` es la clave con la que Claude Code se autentica ante tu gateway (la inventas tú, p. ej. una cadena larga aleatoria).
- Si una clave se pega por error en un chat, revócala y pon una nueva solo en el archivo.

## 2. Gateway compatible con Anthropic

Claude Code no habla directo con NVIDIA: necesita un gateway intermedio que reenvíe el modelo. Ejemplo con LiteLLM (`pip install "litellm[proxy]"`), archivo `litellm.yaml` (sin claves, solo referencias a variables):

```yaml
model_list:
  - model_name: nvidia/nemotron-3.5-super-vl-120b-a12b
    litellm_params:
      model: openai/nvidia/nemotron-3.5-super-vl-120b-a12b
      api_base: https://integrate.api.nvidia.com/v1
      api_key: os.environ/NVIDIA_API_KEY

general_settings:
  master_key: os.environ/ANTHROPIC_AUTH_TOKEN
```

Arrancarlo (terminal 1, con el archivo secreto cargado):

```bash
set +x; set -a; . "$HOME/.config/nvidia/agent.env"; set +a
litellm --config litellm.yaml --port 4000
```

La URL del gateway queda en `http://localhost:4000`. Si lo alojas en otro sitio, usa esa URL.

## 3. Arrancar Claude Code

Terminal 2, misma carga del archivo secreto:

```bash
set +x; set -a; . "$HOME/.config/nvidia/agent.env"; set +a
export ANTHROPIC_BASE_URL="http://localhost:4000"   # o la URL de tu gateway
export ANTHROPIC_MODEL="nvidia/nemotron-3.5-super-vl-120b-a12b"
claude
```

## 4. Permisos

Antes de dejar que el agente cambie archivos o ejecute comandos, confirma la carpeta de trabajo y el modo de aprobación.

## 5. Verificar

Envía una tarea corta («responde OK»). Si falla, revisa sin imprimir valores:

- Archivo cargado: `[ -n "$NVIDIA_API_KEY" ] && echo configurada || echo falta`
- URL del gateway, ID del modelo y acceso de red.
- Que el gateway también tenga `NVIDIA_API_KEY` en su propio entorno.
