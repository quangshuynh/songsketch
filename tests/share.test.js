import assert from "node:assert/strict";
import test from "node:test";
import { decodeSong, encodeSong, payloadFromText } from "../src/lib/share.js";

const sketch = {
  title: "Été 🌙",
  bpm: 93.7,
  progression: ["Am", "unknown"],
  sections: [{
    label: "間奏", tag: "été", warmth: 0.456, cue: "静か",
    lyric: ["café", "夜"], pluck: true, bass: false, kick: true, hat: false, kickFour: true,
  }],
};

async function checkRoundTrip(prefix) {
  const payload = await encodeSong(sketch);
  assert.equal(payload[0], prefix);
  for (const input of [payload, `#s=${payload}`, `https://example.org/app/#s=${payload}&x=1`]) {
    assert.equal(payloadFromText(`  ${input}\n`), payload);
  }
  const song = await decodeSong(payload);
  assert.ok(song.sections[0].id);
  assert.deepEqual(song, {
    ...sketch, bpm: 94, progression: ["Am"],
    sections: [{ ...sketch.sections[0], warmth: 0.46, id: song.sections[0].id }],
  });
}

test("plain links round-trip without compression support", async () => {
  const original = globalThis.CompressionStream;
  try {
    globalThis.CompressionStream = undefined;
    await checkRoundTrip("1");
  } finally {
    globalThis.CompressionStream = original;
  }
});

test("compressed links round-trip with raw deflate", async (t) => {
  try {
    new CompressionStream("deflate-raw");
    new DecompressionStream("deflate-raw");
  } catch {
    return t.skip("Raw deflate unavailable");
  }
  await checkRoundTrip("2");
});

test("invalid input and damaged or unsupported payloads return null", async () => {
  for (const text of [" ", "#s=", "not a payload", "https://example.org/"]) {
    assert.equal(payloadFromText(text), null);
  }
  for (const payload of ["", "1!", "1ew", "1e30", "2AA", "9e30"]) {
    assert.equal(await decodeSong(payload), null);
  }
});
