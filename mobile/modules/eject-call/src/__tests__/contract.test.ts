/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (file: string) => readFileSync(join(__dirname, '../..', file), 'utf8');

const methods = [...read('src/EjectCallModule.ts').matchAll(/^ {2}(\w+)\(/gm)].map(
  ([, name]) => name,
);

/** TypeScript cannot see native code, and a missing function only fails when it is called. */
test.each([
  ['Android', 'android/src/main/java/com/ejectbutton/call/EjectCallModule.kt'],
  ['iOS', 'ios/EjectCallModule.swift'],
])('%s has every function of the contract', (_, file) => {
  const native = [...read(file).matchAll(/Function\("(\w+)"\)/g)].map(([, name]) => name);
  expect(methods.length).toBeGreaterThan(10);
  expect(native.sort()).toEqual([...methods].sort());
});
