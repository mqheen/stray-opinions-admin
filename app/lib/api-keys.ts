// The only env var names a provider may point at. Must match the allowlist in the
// Stray Opinions prompt-lab pipeline, which reads these to call the provider.
export const API_KEY_ENVS = ['GROQ_API_KEY', 'FAL_KEY'] as const;

export function isAllowedApiKeyEnv(name: string): boolean {
    return (API_KEY_ENVS as readonly string[]).includes(name);
}
