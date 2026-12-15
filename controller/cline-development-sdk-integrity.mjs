// Pinned proposal-only SDK sources. Not request-provided configuration.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SDK_SOURCE_SHA = 'f7d56b6faf5c8f5517b8da4983d03199c693454e';
export const SDK_REPOSITORY = 'ansqhd5774-Choi/zgmini';
export const SDK_DIR = fileURLToPath(new URL('./', import.meta.url));
export const SDK_HASHES = Object.freeze({
  'cline-development-request-contract.mjs': 'c04fd926e14b4e858f344f91716bfb5442196fb73ca71cd1ef1e9932e083ae11',
  'cline-development-patch-validator.mjs': '09306cb4098b2c7c22de75f010529a67b95ce63a165fe285455b51dadf02e8a6',
  'cline-development-adapter.mjs': '6d56643e42df03f46dde3bb524ad976bca94bf02506ff420628000b8abd0d827',
  'cline-development-sdk.mjs': '2739063f0de42ab5773037043f8f953a069b2ed693f4b93580ff1336611e0524'
});

// dir injection is for isolated tests only, never for an operation request.
export function verifyPinnedSdk(dir = SDK_DIR) {
  try {
    if (!fs.lstatSync(dir).isDirectory() || fs.lstatSync(dir).isSymbolicLink()) {
      return {status:'FAILED', code:'SDK_DIRECTORY_INVALID'};
    }
    const real = fs.realpathSync(dir);
    const names = Object.keys(SDK_HASHES);
    const sharedDirectory = real === fs.realpathSync(SDK_DIR);
    const actual = fs.readdirSync(real).filter(name =>
      sharedDirectory ? names.includes(name) : name !== '.gitattributes'
    ).sort();
    if (actual.length !== names.length || names.sort().some((name,i)=>name!==actual[i])) {
      return {status:'FAILED', code:'SDK_FILE_SET_MISMATCH'};
    }
    for (const [name, digest] of Object.entries(SDK_HASHES)) {
      const file = path.join(real,name);
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || stat.isSymbolicLink() || fs.realpathSync(file)!==file || stat.size > 128*1024) {
        return {status:'FAILED',code:'SDK_FILE_INVALID'};
      }
      if (createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== digest) {
        return {status:'FAILED',code:'SDK_HASH_MISMATCH'};
      }
    }
    return {status:'PASS',code:'SDK_SOURCE_VERIFIED',sourceSha:SDK_SOURCE_SHA,verified:4};
  } catch {
    return {status:'FAILED',code:'SDK_SOURCE_READ_FAILED'};
  }
}

export async function loadPinnedSdk() {
  const check = verifyPinnedSdk();
  if (check.status !== 'PASS') return check;
  try {
    const adapter = await import(pathToFileURL(path.join(SDK_DIR,'cline-development-adapter.mjs')).href);
    const sdk = await import(pathToFileURL(path.join(SDK_DIR,'cline-development-sdk.mjs')).href);
    if (typeof adapter.prepareClineDevelopment !== 'function' || typeof sdk.runClineSdkDevelopment !== 'function') {
      return {status:'FAILED',code:'SDK_EXPORT_MISMATCH'};
    }
    return {status:'PASS',prepare:adapter.prepareClineDevelopment,run:sdk.runClineSdkDevelopment};
  } catch {
    return {status:'FAILED',code:'SDK_IMPORT_FAILED'};
  }
}
