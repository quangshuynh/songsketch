import assert from "node:assert/strict";
import test from "node:test";
import { addSong, getSong, listSongs, updateSong } from "../src/lib/library.js";
import { starterSong } from "../src/lib/song.js";

test("failed creates and edits can be retried without duplicate sketches", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });

  const save = storage.setItem;
  const fail = () => { throw new DOMException("Full", "QuotaExceededError"); };
  const song = starterSong();
  storage.setItem = fail;
  assert.equal(addSong(song), null);
  assert.deepEqual(listSongs(), []);

  storage.setItem = save;
  const row = addSong(song);
  assert.equal(listSongs().length, 1);

  const edit = { ...song, title: "Revised" };
  storage.setItem = fail;
  assert.equal(updateSong(row.id, edit), null);
  assert.equal(getSong(row.id).title, song.title);

  storage.setItem = save;
  assert.equal(updateSong(row.id, edit).id, row.id);
  assert.equal(getSong(row.id).title, edit.title);
  assert.equal(listSongs().length, 1);
});
