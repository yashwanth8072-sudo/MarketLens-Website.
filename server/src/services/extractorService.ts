import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface ExtractionResult {
  ok: boolean;
  url?: string;
  statusCode?: number;
  pageTitle?: string | null;
  metaDescription?: string | null;
  error?: string;
  code?: string;
}

function resolvePythonExecutable(): string {
  const extractorDir = path.resolve(process.cwd(), "../extractor");
  const venvLinux = path.join(extractorDir, ".venv/bin/python");
  const venvWin = path.join(extractorDir, ".venv/Scripts/python.exe");
  if (fs.existsSync(venvLinux)) return venvLinux;
  if (fs.existsSync(venvWin)) return venvWin;
  return "python3";
}

export async function extractWebsiteMetadata(rawUrl: string): Promise<ExtractionResult> {
  const scriptPath = path.resolve(process.cwd(), "../extractor/extract.py");
  const pythonBin = resolvePythonExecutable();

  if (!fs.existsSync(scriptPath)) {
    return {
      ok: false,
      error: "Website metadata extractor script not found.",
      code: "EXTRACTOR_MISSING",
    };
  }

  try {
    const { stdout } = await execFileAsync(pythonBin, [scriptPath, rawUrl], {
      timeout: 10_000,
      maxBuffer: 1024 * 1024,
    });
    const parsed = JSON.parse(stdout.trim()) as ExtractionResult;
    return parsed;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown extraction error";
    return {
      ok: false,
      error: `Unable to extract metadata safely: ${message}`,
      code: "EXTRACTION_FAILED",
    };
  }
}
