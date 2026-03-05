/**
 * OpenClaw & AppleScript Helpers for Scholar OS Bridge
 *
 * SAFETY RULES:
 * - All commands run in PREVIEW mode by default
 * - OPENCLAW_TEST_MODE=true prevents any real OS commands
 * - Real commands require explicit user confirmation
 *
 * The PWA/frontend NEVER executes OS-level commands directly.
 * All OS interactions go through this bridge layer.
 */

import { execSync } from 'child_process';

/**
 * Check if OpenClaw CLI is available on this Mac.
 * Returns true if `which openclaw` succeeds or if the gateway is reachable.
 */
export async function checkOpenClawAvailable() {
    try {
        // Check for CLI
        execSync('which openclaw', { stdio: 'pipe' });
        return true;
    } catch {
        // Check for gateway
        try {
            const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL || 'http://localhost:8765';
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 2000);
            const res = await fetch(`${gatewayUrl}/health`, { signal: controller.signal });
            clearTimeout(timeout);
            return res.ok;
        } catch {
            return false;
        }
    }
}

/**
 * Run an AppleScript command.
 * In test mode, returns a preview of what would be executed.
 *
 * @param {string} script - The AppleScript source code
 * @param {object} opts
 * @param {boolean} opts.preview - If true, return preview without executing
 * @returns {{ status: string, output?: string, script: string }}
 */
export function runAppleScript(script, { preview = true } = {}) {
    if (preview || process.env.OPENCLAW_TEST_MODE === 'true') {
        console.log('[AppleScript] Preview mode — script NOT executed');
        console.log('[AppleScript] Would run:', script.substring(0, 200));
        return {
            status: 'preview',
            script,
            message: 'Preview mode active. Script was NOT executed.',
        };
    }

    try {
        // Escape single quotes in the script for shell safety
        const escaped = script.replace(/'/g, "'\\''");
        const output = execSync(`osascript -e '${escaped}'`, {
            encoding: 'utf-8',
            timeout: 10000,
        });
        return { status: 'executed', output: output.trim(), script };
    } catch (err) {
        return { status: 'error', error: err.message, script };
    }
}

/**
 * Run an OpenClaw skill.
 * In test mode, returns a preview.
 *
 * @param {string} skillName - The OpenClaw skill to run
 * @param {object} params - Parameters to pass to the skill
 * @param {object} opts
 * @param {boolean} opts.preview - If true, return preview without executing
 */
export function runOpenClawSkill(skillName, params = {}, { preview = true } = {}) {
    const command = `openclaw run ${skillName} ${JSON.stringify(params)}`;

    if (preview || process.env.OPENCLAW_TEST_MODE === 'true') {
        console.log('[OpenClaw] Preview mode — command NOT executed');
        console.log('[OpenClaw] Would run:', command);
        return {
            status: 'preview',
            command,
            skillName,
            params,
            message: 'Preview mode active. Command was NOT executed.',
        };
    }

    try {
        const output = execSync(command, { encoding: 'utf-8', timeout: 30000 });
        return { status: 'executed', output: output.trim(), command };
    } catch (err) {
        return { status: 'error', error: err.message, command };
    }
}
