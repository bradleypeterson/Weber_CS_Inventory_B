// Exercise the user-facing scripts in a disposable checkout. Fake npm records the
// package and arguments so failure tests never alter a developer's dependencies.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const windows = process.platform === "win32";
const shells = windows ? ["powershell", ...(process.env.BASH_EXE ? ["bash"] : [])] : ["bash"];

for (const shell of shells) {
  test(shell + " setup and launcher", () => {
    const cwd = mkdtempSync(path.join(tmpdir(), "inventory setup "));
    const repo = path.join(cwd, "test checkout");
    const bin = path.join(cwd, "bin");
    const ps = shell === "powershell";
    const extension = ps ? ".ps1" : ".sh";
    const log = path.join(repo, "calls.txt");
    const webEnv = path.join(repo, "web", ".env");
    const apiEnv = path.join(repo, "api", ".env");
    const env = { ...process.env, TEST_NODE: "v22.1.0", FAIL_PACKAGE: "" };
    const pathKey = Object.keys(env).find(key => key.toUpperCase() === "PATH");
    env[pathKey] = bin + path.delimiter + env[pathKey];

    function writeStub(name, body) {
      writeFileSync(path.join(bin, name), body, { mode: 0o755 });
    }
    function run(name, prelude = "") {
      const script = path.join(repo, name + extension);
      const args = ps
        ? ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command",
           prelude + " & $env:TEST_SCRIPT; if (!$?) { exit 1 }"]
        : [script];
      const result = spawnSync(ps ? "powershell.exe" : (process.env.BASH_EXE || "bash"), args,
        { cwd, env: { ...env, TEST_SCRIPT: script }, encoding: "utf8", timeout: 20000 });
      if (result.error) throw result.error;
      return { code: result.status, output: result.stdout + result.stderr };
    }
    function calls() {
      return readFileSync(log, "utf8").trim().split(/\r?\n/);
    }
    try {
      mkdirSync(bin);
      for (const pkg of ["@types", "api", "web"]) mkdirSync(path.join(repo, pkg), { recursive: true });
      for (const name of ["setup", "start_dev"]) {
        copyFileSync(path.join(root, name + extension), path.join(repo, name + extension));
      }
      if (ps) {
        writeStub("node.cmd", "@echo %TEST_NODE%\r\n");
        writeStub("npm.cmd", "@echo off\r\nfor %%d in (.) do set pkg=%%~nxd\r\n" +
          ">>..\\calls.txt echo %pkg% %*\r\nif \"%pkg%\"==\"%FAIL_PACKAGE%\" exit /b 7\r\nexit /b 0\r\n");
      } else {
        writeStub("node", "#!/bin/sh\necho \"$TEST_NODE\"\n");
        writeStub("npm", "#!/bin/sh\npkg=$(basename \"$PWD\")\necho \"$pkg $*\" >> ../calls.txt\n[ \"$pkg\" != \"$FAIL_PACKAGE\" ]\n");
        writeStub("npx", "#!/bin/sh\nprintf '%s\\n' \"$@\" > calls.txt\n");
      }

      env.TEST_NODE = "v23.0.0";
      assert.notEqual(run("setup").code, 0);
      assert.equal(existsSync(log), false);
      env.TEST_NODE = "v22.1.0";
      env.FAIL_PACKAGE = "api";
      assert.notEqual(run("setup").code, 0);
      assert.deepEqual(calls(), ["@types ci", "api ci"]);
      assert.equal(existsSync(webEnv), false);

      env.FAIL_PACKAGE = "";
      writeFileSync(log, "");
      const fresh = run("setup");
      assert.equal(fresh.code, 0, fresh.output);
      assert.deepEqual(calls(), ["@types ci", "api ci", "web ci"]);
      assert.match(fresh.output, /Create api\/\.env/);
      assert.equal(readFileSync(webEnv, "utf8").trim(), "VITE_API_URL=http://localhost:8080");
      assert.equal(existsSync(apiEnv), false);

      writeFileSync(webEnv, "VITE_API_URL=http://localhost:9090\n");
      writeFileSync(apiEnv, "PORT=9090\n");
      const repeat = run("setup");
      assert.equal(repeat.code, 0, repeat.output);
      assert.doesNotMatch(repeat.output, /Create api\/\.env/);
      assert.equal(readFileSync(webEnv, "utf8"), "VITE_API_URL=http://localhost:9090\n");
      assert.equal(readFileSync(apiEnv, "utf8"), "PORT=9090\n");

      // Capture the launch requests without opening windows or long-running servers.
      writeFileSync(log, "");
      const launch = run("start_dev", ps ?
        "function Start-Process($FilePath,$WorkingDirectory,$ArgumentList) { " +
        "Add-Content -LiteralPath (Join-Path (Split-Path $env:TEST_SCRIPT) 'calls.txt') " +
        "-Value ($WorkingDirectory + '|' + ($ArgumentList -join ' ')) };" : "");
      assert.equal(launch.code, 0, launch.output);
      if (ps) {
        assert.deepEqual(calls(), ["api", "web"].map(pkg =>
          path.join(repo, pkg) + "|-NoProfile -NoExit -Command npm.cmd run dev"));
      } else {
        assert.deepEqual(calls().slice(-2), ["npm --prefix api run dev", "npm --prefix web run dev"]);
        assert.ok(calls().includes("--kill-others"));
      }
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}
