"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  roundMoney,
  toMinor,
  fromMinor,
  isValidMoney,
  isPositiveMoney,
  isValidObjectId,
} = require("../utlils/money");

test("roundMoney rounds to two decimals without float drift", () => {
  assert.equal(roundMoney(0.1 + 0.2), 0.3);
  assert.equal(roundMoney(10.005), 10.01);
  assert.equal(roundMoney("12.3"), 12.3);
  assert.ok(Number.isNaN(roundMoney("abc")));
});

test("minor unit conversion round-trips", () => {
  assert.equal(toMinor(19.99), 1999);
  assert.equal(fromMinor(1999), 19.99);
  assert.equal(toMinor(0.1 + 0.2), 30);
});

test("money validation", () => {
  assert.equal(isValidMoney(10.25), true);
  assert.equal(isValidMoney("10.25"), true);
  assert.equal(isValidMoney(10.255), false);
  assert.equal(isValidMoney(""), false);
  assert.equal(isValidMoney(null), false);
  assert.equal(isPositiveMoney(0), false);
  assert.equal(isPositiveMoney(-5), false);
  assert.equal(isPositiveMoney(0.01), true);
});

test("object id validation", () => {
  assert.equal(isValidObjectId("64b7f0c2a1b2c3d4e5f60718"), true);
  assert.equal(isValidObjectId("not-an-id"), false);
  assert.equal(isValidObjectId("123"), false);
});
