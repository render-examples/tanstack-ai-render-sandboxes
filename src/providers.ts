import { claudeCodeText } from '@tanstack/ai-claude-code'
import { codexText } from '@tanstack/ai-codex'

function required(env: NodeJS.ProcessEnv, name: string) {
  if (!env[name]?.trim()) throw new Error('Set ' + name + ' in .env or your shell.')
  return env[name]!
}

export function selectAgent(name: string | undefined, env: NodeJS.ProcessEnv) {
  if (name !== 'claude' && name !== 'codex') throw new Error('Usage: npm start -- claude|codex')
  required(env, 'RENDER_API_KEY')
  required(env, 'RENDER_WORKSPACE_ID')
  if (name === 'claude') {
    return {
      name,
      adapter: claudeCodeText('sonnet', {
        authMode: 'api-key',
        permissionMode: 'bypassPermissions',
      }),
      secrets: { ANTHROPIC_API_KEY: required(env, 'ANTHROPIC_API_KEY') } as Record<string, string>,
      install:
        'npm install --global --include=optional @anthropic-ai/claude-code@2.1.346 && claude --version',
    }
  }
  return {
    name,
    adapter: codexText('gpt-6.3-astra', { authMode: 'api-key', sandboxMode: 'danger-full-access' }),
    secrets: { CODEX_API_KEY: required(env, 'OPENAI_API_KEY') } as Record<string, string>,
    install: 'npm install --global --include=optional @openai/codex@0.177.4 && codex --version',
  }
}
