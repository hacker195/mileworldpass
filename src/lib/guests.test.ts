import { describe, it as test } from "node:test";
import assert from "node:assert/strict";
import { accessCodeFor, findReservationByGuestName, searchGuests, visibleMembers, welcomeGreeting } from "./guests";

describe("Updated invitation roster", () => {
  for (const name of ["Izzy Grass", "Talia de la Cruz", "Lara Georgia", "Gracie Moore", "Studio Sanchez", "Nathy Kallus", "Roque Chaparro", "Rosa Vogler"]) {
    test(`${name} no longer has invitation access`, () => {
      assert.equal(findReservationByGuestName(name), undefined);
      assert.equal(accessCodeFor(name), "");
      assert.deepEqual(searchGuests(name), []);
    });
  }
  test("Soledad and Fabio share one pass and both see their group", () => {
    const names = ["Soledad Noguera", "Fabio Florentin"];
    for (const name of names) {
      assert.equal(accessCodeFor(name), "MW110");
      assert.deepEqual(visibleMembers(name).map((member) => member.nombre), names);
      assert.equal(searchGuests(name)[0]?.nombre, name);
    }
  });
  test("Soledad receives Bienvenida", () => {
    assert.equal(welcomeGreeting("Soledad Noguera"), "Bienvenida");
  });
  test("existing passes retain their codes", () => {
    assert.equal(accessCodeFor("Ramon Montiel"), "MW106");
    assert.equal(accessCodeFor("Angela Gamarra"), "MW109");
  });
});