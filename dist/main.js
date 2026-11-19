"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// main.ts
const electron_1 = require("electron");
const child_process_1 = require("child_process");
const path = __importStar(require("node:path"));
const ansi_up_1 = __importDefault(require("ansi-up"));
// --- Sudo -> pkexec Command Transformation & Polkit Helpers ---
const POLKIT_ENV_KEYS = [
    'DISPLAY',
    'WAYLAND_DISPLAY',
    'XAUTHORITY',
    'XDG_RUNTIME_DIR',
    'DBUS_SESSION_BUS_ADDRESS',
];
const SUDO_NO_ARG_FLAGS = new Set([
    '-n', '--non-interactive',
    '-S', '--stdin',
    '-E', '--preserve-env',
    '-H', '--set-home',
    '-k', '--reset-timestamp',
    '-K', '--remove-timestamp',
    '-b', '--background',
    '-i', '--login',
    '-s', '--shell',
    '-v', '--validate',
    '-A', '--askpass',
    '-P',
]);
const SUDO_ARG_FLAGS = new Set([
    '-p', '--prompt',
    '-g', '--group',
    '-C', '--close-from',
    '-D', '--chdir',
    '-h', '--host',
    '-r', '--role',
    '-t', '--type',
    '-T', '--command-timeout',
    '-U', '--other-user',
]);
const SHELL_BUILTINS = new Set([
    'cd', 'export', 'unset', 'alias', 'unalias', 'eval', 'source', '.',
    'builtin', 'declare', 'local', 'readonly', 'typeset', 'set', 'shopt',
    'ulimit', 'umask', 'read', 'pushd', 'popd', 'dirs',
]);
function shellSingleQuote(str) {
    return `'${str.replace(/'/g, `'\\''`)}'`;
}
function buildShellEnv() {
    const env = {
        ...process.env,
        PS1: 'PROMPT_#END# ', // Custom prompt for detection
    };
    for (const key of POLKIT_ENV_KEYS) {
        if (process.env[key] !== undefined) {
            env[key] = process.env[key];
        }
    }
    return env;
}
function findMatchingParen(src, openIndex) {
    let depth = 1;
    let i = openIndex + 1;
    let inSingle = false;
    let inDouble = false;
    while (i < src.length) {
        const ch = src[i];
        if (inSingle) {
            if (ch === "'")
                inSingle = false;
            i++;
            continue;
        }
        if (ch === '\\' && i + 1 < src.length) {
            i += 2;
            continue;
        }
        if (inDouble) {
            if (ch === '"') {
                inDouble = false;
            }
            else if (ch === '$' && src[i + 1] === '(') {
                const innerEnd = findMatchingParen(src, i + 1);
                i = innerEnd + 1;
                continue;
            }
            i++;
            continue;
        }
        if (ch === "'") {
            inSingle = true;
        }
        else if (ch === '"') {
            inDouble = true;
        }
        else if (ch === '(') {
            depth++;
        }
        else if (ch === ')') {
            depth--;
            if (depth === 0)
                return i;
        }
        i++;
    }
    return src.length - 1;
}
function tokenizeSegment(segment) {
    const tokens = [];
    let i = 0;
    while (i < segment.length) {
        while (i < segment.length && (segment[i] === ' ' || segment[i] === '\t')) {
            i++;
        }
        if (i >= segment.length)
            break;
        const start = i;
        let unquoted = '';
        let hasQuotes = false;
        let inSingle = false;
        let inDouble = false;
        while (i < segment.length) {
            const ch = segment[i];
            if (inSingle) {
                if (ch === "'") {
                    inSingle = false;
                }
                i++;
                continue;
            }
            if (ch === '\\' && i + 1 < segment.length) {
                unquoted += segment[i + 1];
                i += 2;
                continue;
            }
            if (inDouble) {
                if (ch === '"') {
                    inDouble = false;
                }
                else if (ch === '$' && segment[i + 1] === '(') {
                    const closeIdx = findMatchingParen(segment, i + 1);
                    i = closeIdx + 1;
                    continue;
                }
                i++;
                continue;
            }
            if (ch === ' ' || ch === '\t') {
                break;
            }
            if (ch === "'") {
                inSingle = true;
                hasQuotes = true;
                i++;
                continue;
            }
            if (ch === '"') {
                inDouble = true;
                hasQuotes = true;
                i++;
                continue;
            }
            if (ch === '$' && segment[i + 1] === '(') {
                const closeIdx = findMatchingParen(segment, i + 1);
                unquoted += segment.slice(i, closeIdx + 1);
                i = closeIdx + 1;
                continue;
            }
            unquoted += ch;
            i++;
        }
        tokens.push({
            raw: segment.slice(start, i),
            unquoted,
            hasQuotes,
            start,
            end: i,
        });
    }
    return tokens;
}
function needsShellWrapper(restTokens) {
    if (restTokens.length === 0)
        return false;
    const first = restTokens[0];
    const second = restTokens[1];
    // Unquoted redirects anywhere in the command (>, >>, <, <<, 2>, &>, etc.)
    const hasRedirect = restTokens.some((t) => t.unquoted.includes('>') || t.unquoted.includes('<'));
    if (hasRedirect)
        return true;
    // Already running an explicit subshell like `bash -c ...` or `sh -c ...`
    if (!first.hasQuotes &&
        (first.unquoted === 'bash' || first.unquoted === 'sh' || first.unquoted === 'zsh') &&
        second &&
        !second.hasQuotes &&
        second.unquoted === '-c') {
        return false;
    }
    // Leading environment variable assignments (e.g. DEBIAN_FRONTEND=noninteractive apt ...)
    if (!first.hasQuotes && /^[A-Za-z_][A-Za-z0-9_]*=/.test(first.unquoted)) {
        return true;
    }
    // Shell builtins that pkexec cannot execute directly as binaries (cd, export, etc.)
    if (!first.hasQuotes && SHELL_BUILTINS.has(first.unquoted)) {
        return true;
    }
    // Unquoted shell expansions, globs, subshells, or tilde paths
    for (const tok of restTokens) {
        if (tok.unquoted.includes('$') ||
            tok.unquoted.includes('`') ||
            tok.unquoted.includes('*') ||
            tok.unquoted.includes('?') ||
            tok.unquoted.includes('[') ||
            tok.unquoted.includes(']') ||
            tok.unquoted === '~' ||
            tok.unquoted.startsWith('~/')) {
            return true;
        }
    }
    return false;
}
function transformSingleSegment(segment) {
    const leadingWsMatch = segment.match(/^(\s*)/);
    const leadingWs = leadingWsMatch ? leadingWsMatch[1] : '';
    const trailingWsMatch = segment.match(/(\s*)$/);
    const trailingWs = trailingWsMatch ? trailingWsMatch[1] : '';
    const tokens = tokenizeSegment(segment);
    if (tokens.length === 0) {
        return { text: segment, usesPkexec: false };
    }
    let cmdIdx = 0;
    const commandPrefixes = new Set(['then', 'else', 'do', 'elif', '{', '(']);
    while (cmdIdx < tokens.length && !tokens[cmdIdx].hasQuotes && commandPrefixes.has(tokens[cmdIdx].raw)) {
        cmdIdx++;
    }
    if (cmdIdx >= tokens.length) {
        return { text: segment, usesPkexec: false };
    }
    const cmdTok = tokens[cmdIdx];
    if (cmdTok.hasQuotes || cmdTok.raw !== 'sudo') {
        return { text: segment, usesPkexec: false };
    }
    // Parse and strip unsupported sudo flags
    let idx = cmdIdx + 1;
    let userArgs = [];
    while (idx < tokens.length) {
        const tok = tokens[idx];
        if (tok.hasQuotes || !tok.raw.startsWith('-') || tok.raw === '-') {
            break;
        }
        const flag = tok.raw;
        if (flag === '--') {
            idx++;
            break;
        }
        if (flag === '-u' || flag === '--user') {
            if (idx + 1 < tokens.length) {
                userArgs = ['--user', tokens[idx + 1].raw];
                idx += 2;
                continue;
            }
            idx++;
            continue;
        }
        if (flag.startsWith('-u') && flag.length > 2) {
            userArgs = ['--user', flag.slice(2)];
            idx++;
            continue;
        }
        if (flag.startsWith('--user=')) {
            userArgs = ['--user', flag.slice('--user='.length)];
            idx++;
            continue;
        }
        if (SUDO_NO_ARG_FLAGS.has(flag) || /^-[nSEHkKbisvAP]+$/.test(flag)) {
            idx++;
            continue;
        }
        if (SUDO_ARG_FLAGS.has(flag)) {
            idx += idx + 1 < tokens.length ? 2 : 1;
            continue;
        }
        if (/^--(prompt|group|close-from|chdir|host|role|type|command-timeout|other-user)=/.test(flag)) {
            idx++;
            continue;
        }
        // Strip any other single sudo flag before command
        idx++;
    }
    const prefixText = cmdIdx > 0 ? segment.slice(0, tokens[cmdIdx].start) : leadingWs;
    const pkexecParts = ['pkexec', ...userArgs];
    const restTokens = tokens.slice(idx);
    if (restTokens.length === 0) {
        return {
            text: `${prefixText}${pkexecParts.join(' ')} bash${trailingWs}`,
            usesPkexec: true,
        };
    }
    const restRaw = segment.slice(restTokens[0].start, restTokens[restTokens.length - 1].end);
    if (needsShellWrapper(restTokens)) {
        return {
            text: `${prefixText}${pkexecParts.join(' ')} bash -c ${shellSingleQuote(restRaw)}${trailingWs}`,
            usesPkexec: true,
        };
    }
    return {
        text: `${prefixText}${pkexecParts.join(' ')} ${restRaw}${trailingWs}`,
        usesPkexec: true,
    };
}
function transformSudoCommand(input) {
    let usesPkexec = false;
    let result = '';
    let segStart = 0;
    let i = 0;
    let inSingle = false;
    let inDouble = false;
    let parenDepth = 0;
    let braceDepth = 0;
    const flushSegment = (endIdx) => {
        const rawSeg = input.slice(segStart, endIdx);
        const transformed = transformSingleSegment(rawSeg);
        if (transformed.usesPkexec)
            usesPkexec = true;
        result += transformed.text;
    };
    while (i < input.length) {
        const ch = input[i];
        if (inSingle) {
            if (ch === "'")
                inSingle = false;
            i++;
            continue;
        }
        if (ch === '\\' && i + 1 < input.length) {
            i += 2;
            continue;
        }
        // Recursively transform $( ... ) inside double quotes or unquoted text
        if (ch === '$' && input[i + 1] === '(') {
            const closeIdx = findMatchingParen(input, i + 1);
            const innerRaw = input.slice(i + 2, closeIdx);
            const innerRes = transformSudoCommand(innerRaw);
            if (innerRes.usesPkexec)
                usesPkexec = true;
            // Rebuild current segment slice up to `i`, append transformed $(...), and continue
            const prefixBeforeSub = input.slice(segStart, i);
            const reconstructed = `${prefixBeforeSub}$(${innerRes.command})`;
            // Replace input segment dynamically by flushing and splicing
            const remaining = input.slice(closeIdx + 1);
            const updatedInput = input.slice(0, segStart) + reconstructed + remaining;
            const offsetDelta = reconstructed.length - (closeIdx + 1 - segStart);
            input = updatedInput;
            i = closeIdx + 1 + offsetDelta;
            continue;
        }
        if (inDouble) {
            if (ch === '"')
                inDouble = false;
            i++;
            continue;
        }
        if (ch === "'") {
            inSingle = true;
            i++;
            continue;
        }
        if (ch === '"') {
            inDouble = true;
            i++;
            continue;
        }
        // Comment until newline
        if (ch === '#' && (i === 0 || /\s/.test(input[i - 1]))) {
            const nlIdx = input.indexOf('\n', i);
            if (nlIdx === -1) {
                i = input.length;
                break;
            }
            i = nlIdx;
            continue;
        }
        if (ch === '(') {
            parenDepth++;
            i++;
            continue;
        }
        if (ch === ')') {
            if (parenDepth > 0)
                parenDepth--;
            i++;
            continue;
        }
        if (ch === '{') {
            braceDepth++;
            i++;
            continue;
        }
        if (ch === '}') {
            if (braceDepth > 0)
                braceDepth--;
            i++;
            continue;
        }
        if (parenDepth === 0 && braceDepth === 0) {
            // Top-level command separators: &&, ||, ;, |, &, \n
            if ((ch === '&' && input[i + 1] === '&') ||
                (ch === '|' && input[i + 1] === '|')) {
                flushSegment(i);
                result += input.slice(i, i + 2);
                i += 2;
                segStart = i;
                continue;
            }
            // Skip redirects like 2>&1 or &> or >| before treating & or | as separators
            if (ch === '&' && input[i + 1] === '>') {
                i += 2;
                continue;
            }
            if (ch === '>' && input[i + 1] === '|') {
                i += 2;
                continue;
            }
            if ((ch === '>' || ch === '<') && input[i + 1] === '&') {
                i += 2;
                continue;
            }
            if (ch === ';' || ch === '|' || ch === '&' || ch === '\n') {
                flushSegment(i);
                result += ch;
                i += 1;
                segStart = i;
                continue;
            }
        }
        i++;
    }
    flushSegment(input.length);
    return { command: result, usesPkexec };
}
async function checkPolkitAvailable(env) {
    if (process.platform !== 'linux') {
        return { ok: true };
    }
    const pkexecFound = await new Promise((resolve) => {
        (0, child_process_1.execFile)('which', ['pkexec'], { env }, (err, stdout) => {
            resolve(!err && stdout.trim().length > 0);
        });
    });
    if (!pkexecFound) {
        return {
            ok: false,
            error: 'Admin password dialog is not available: pkexec is not installed or not in PATH. Install polkit and try again.',
        };
    }
    if (!env.DISPLAY && !env.WAYLAND_DISPLAY) {
        return {
            ok: false,
            error: 'Admin password dialog is not available: neither DISPLAY nor WAYLAND_DISPLAY is set in the environment.',
        };
    }
    const agentRunning = await new Promise((resolve) => {
        (0, child_process_1.execFile)('ps', ['-eo', 'args='], { env }, (err, stdout) => {
            if (err || !stdout) {
                resolve(false);
                return;
            }
            const agentPattern = /(?:^|\/)(?:[^\s/]*polkit[^\s/]*agent[^\s/]*|lxpolkit|xfce-polkit|hyprpolkitagent|lxqt-policykit-agent|mate-polkit|pantheon-agent-polkit|ukui-polkit|deepin-polkit-authentication-agent|gnome-shell|cinnamon)(?:\s|$)/i;
            const lines = stdout.split('\n');
            resolve(lines.some((line) => agentPattern.test(line)));
        });
    });
    if (!agentRunning) {
        return {
            ok: false,
            error: 'Admin password dialog is not available: no polkit authentication agent is running. Start one (for example polkit-gnome-authentication-agent-1) and try again.',
        };
    }
    return { ok: true };
}
// This function creates the main browser window.
const createWindow = () => {
    // Create the browser window.
    const win = new electron_1.BrowserWindow({
        width: 900,
        height: 1000,
        minWidth: 900, // minimum resizable width
        minHeight: 600, // minimum resizable height
        maxWidth: 1920, // optional maximum width
        maxHeight: 1080, // optional maximum height
        resizable: true, // allow user to resize
        frame: false,
        titleBarStyle: 'hidden',
        backgroundColor: '#09090b',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
        },
    });
    const userShells = {};
    electron_1.ipcMain.handle('run-command', async (event, cmd) => {
        const senderId = event.sender.id;
        const shellEnv = buildShellEnv();
        if (!userShells[senderId] || userShells[senderId].exitCode !== null) {
            const shellPath = process.env.SHELL || (process.platform === 'win32' ? 'powershell.exe' : '/bin/bash');
            const shell = (0, child_process_1.spawn)(shellPath, [], {
                stdio: ['pipe', 'pipe', 'pipe'],
                cwd: process.cwd(),
                env: shellEnv,
            });
            shell.on('error', (err) => {
                console.error('Shell process error:', err);
                event.sender.send('stream-output', { text: `[Shell Error: ${err.message}]`, isError: true });
                delete userShells[senderId];
            });
            userShells[senderId] = shell;
        }
        const shell = userShells[senderId];
        const trimmedCmd = cmd.trim();
        const { command: finalCmd, usesPkexec } = transformSudoCommand(trimmedCmd);
        if (usesPkexec) {
            const polkitStatus = await checkPolkitAvailable(shellEnv);
            if (!polkitStatus.ok) {
                const msg = polkitStatus.error;
                event.sender.send('stream-output', { text: `${msg}\n`, isError: true });
                return msg;
            }
        }
        return new Promise((resolve) => {
            let output = '';
            let error = '';
            let maxTimeout = null;
            let buffer = '';
            const onStdout = (data) => {
                const dataStr = data.toString();
                buffer += dataStr;
                output += dataStr;
                event.sender.send('stream-output', { text: dataStr, isError: false });
                // Check for prompt to detect command completion
                if (buffer.includes('PROMPT_#END#')) {
                    cleanup();
                    resolve((output + error).trim());
                }
            };
            const onStderr = (data) => {
                const dataStr = data.toString();
                buffer += dataStr;
                error += dataStr;
                event.sender.send('stream-output', { text: dataStr, isError: true });
                // Check for prompt in stderr too (some commands write prompts here)
                if (buffer.includes('PROMPT_#END#')) {
                    cleanup();
                    resolve((output + error).trim());
                }
            };
            const cleanup = () => {
                shell.stdout.off('data', onStdout);
                shell.stderr.off('data', onStderr);
                if (maxTimeout)
                    clearTimeout(maxTimeout);
                buffer = ''; // Reset buffer for next command
            };
            // Fallback: max 5 minutes to prevent hanging
            maxTimeout = setTimeout(() => {
                cleanup();
                event.sender.send('stream-output', { text: 'Command timed out after 5 minutes.', isError: true });
                resolve((output + error + '\n[ERROR: Command timed out after 5 minutes.]').trim());
            }, 5 * 60 * 1000); // 5 minutes
            shell.stdout.on('data', onStdout);
            shell.stderr.on('data', onStderr);
            // Write command and ensure prompt is triggered
            const shellCommand = usesPkexec
                ? `${finalCmd}\n__ct_ec=$?; if [ $__ct_ec -eq 126 ]; then echo "Authentication cancelled by user"; elif [ $__ct_ec -eq 127 ]; then echo "Authentication failed (not authorized)"; fi\necho _CURRENT_DIR:$PWD; echo PROMPT_#END#\n`
                : `${finalCmd}\necho _CURRENT_DIR:$PWD; echo PROMPT_#END#\n`;
            shell.stdin.write(shellCommand);
        });
    });
    // ipcMain.handle('ansi-to-html', async (event, ansiText: string) => {
    //   const converter = new Convert({
    //     fg: '#FFF',       // default foreground
    //     bg: '#000',       // default background
    //     newline: true,    // preserve newlines
    //     escapeXML: true,  // escape HTML chars
    //     stream: true,     // treat as stream (important!)
    //     // DO NOT strip spaces
    //     // 'ansi-to-html' may strip leading spaces if stream=false
    //   });
    //   console.log("Converting ANSI to HTML:", JSON.stringify(ansiText));
    //   const html = converter.toHtml(ansiText);
    //   console.log("Converted ANSI to HTML:", html);
    //   return html;
    // });
    // main.ts (add this after you create BrowserWindow)
    electron_1.ipcMain.handle('ansi-to-html', async (event, ansiText) => {
        const ansi_up = new ansi_up_1.default.AnsiUp();
        console.log("Converting ANSI to HTML:", JSON.stringify(ansiText));
        const html = ansi_up.ansi_to_html(ansiText);
        console.log("Converted ANSI to HTML:", html);
        return html;
    });
    electron_1.ipcMain.on("window-control", (event, action) => {
        const win = electron_1.BrowserWindow.fromWebContents(event.sender);
        if (!win)
            return;
        if (action === "minimize") {
            win.minimize();
        }
        else if (action === "maximize") {
            if (win.isMaximized()) {
                win.unmaximize();
            }
            else {
                win.maximize();
            }
        }
        else if (action === "close") {
            win.close();
        }
    });
    // Load the index.html file into the window.
    const indexPath = path.join(__dirname, 'index.html');
    win.loadFile(indexPath);
    // Clean up shell on window close
    win.on('closed', () => {
        const senderId = win.webContents.id;
        if (userShells[senderId]) {
            userShells[senderId].kill();
            delete userShells[senderId];
        }
    });
};
// This method is called when Electron has finished initialization
electron_1.app.whenReady().then(() => {
    createWindow();
    // On macOS, re-create a window when the dock icon is clicked
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
// Quit the app when all windows are closed, except on macOS.
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
//# sourceMappingURL=main.js.map