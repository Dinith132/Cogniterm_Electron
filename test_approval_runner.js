// Automated test runner for Approval Mode: Approve, Reject, Approve all
const { app, BrowserWindow, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

const userShells = {};

ipcMain.handle('run-command', async (event, cmd) => {
  const senderId = event.sender.id;
  if (!userShells[senderId]) {
    const shellPath = process.env.SHELL || '/bin/bash';
    userShells[senderId] = spawn(shellPath, [], {
      stdio: ['pipe', 'pipe', 'pipe'],
      cwd: process.cwd(),
      env: { ...process.env, PS1: 'PROMPT_#END# ' },
    });
  }

  const shell = userShells[senderId];
  let finalCmd = cmd.trim();
  if (finalCmd.startsWith("sudo ")) {
    finalCmd = "pkexec " + finalCmd.slice(5);
  }

  return new Promise((resolve) => {
    let output = '';
    let error = '';
    let buffer = '';

    const onStdout = (data) => {
      const dataStr = data.toString();
      buffer += dataStr;
      output += dataStr;
      event.sender.send('stream-output', { text: dataStr, isError: false });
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
      if (buffer.includes('PROMPT_#END#')) {
        cleanup();
        resolve((output + error).trim());
      }
    };

    const cleanup = () => {
      shell.stdout.off('data', onStdout);
      shell.stderr.off('data', onStderr);
      buffer = '';
    };

    shell.stdout.on('data', onStdout);
    shell.stderr.on('data', onStderr);
    shell.stdin.write(`${finalCmd}\necho _CURRENT_DIR:$PWD; echo PROMPT_#END#\n`);
  });
});

ipcMain.on("window-control", () => {});

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'dist', 'preload.js'),
    },
  });

  win.webContents.on('console-message', (event, level, message) => {
    console.log('[Renderer Console]', message);

    // Watch for card creations and trigger automated user clicks
    if (message.includes('1. Creating approval card: reqId="req-test-101", stepId="step_1"')) {
      console.log('[Test Runner] Detected Card for step_1 -> will click Approve in 200ms');
      setTimeout(() => {
        win.webContents.executeJavaScript(`(() => {
          const btn = document.querySelector('.approval-card[data-step-id="step_1"] .btn-approve');
          console.log('[Test Inject] Clicking Approve for step_1:', !!btn);
          btn?.click();
        })()`);
      }, 200);
    }

    if (message.includes('1. Creating approval card: reqId="req-test-101", stepId="step_2"')) {
      console.log('[Test Runner] Detected Card for step_2 -> will click Reject in 200ms');
      setTimeout(() => {
        win.webContents.executeJavaScript(`(() => {
          const btn = document.querySelector('.approval-card[data-step-id="step_2"] .btn-reject');
          console.log('[Test Inject] Clicking Reject for step_2:', !!btn);
          btn?.click();
        })()`);
      }, 200);
    }

    if (message.includes('1. Creating approval card: reqId="req-test-101", stepId="step_3"')) {
      console.log('[Test Runner] Detected Card for step_3 -> will click Approve all in 200ms');
      setTimeout(() => {
        win.webContents.executeJavaScript(`(() => {
          const btn = document.querySelector('.approval-card[data-step-id="step_3"] .btn-approve-all');
          console.log('[Test Inject] Clicking Approve all for step_3:', !!btn);
          btn?.click();
        })()`);
      }, 200);
    }

    if (message.includes('STEP_4_AUTORUN_CONFIRMED')) {
      console.log('[Test Runner] SUCCESS! Step 4 auto-run verified. Shutting down test...');
      setTimeout(() => {
        app.quit();
        process.exit(0);
      }, 500);
    }
  });

  win.loadURL(`file://${path.join(__dirname, 'dist', 'index.html')}?backend=http://127.0.0.1:8008`);
});
