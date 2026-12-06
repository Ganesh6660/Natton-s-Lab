/* The name filter: real names (many Indian names contain rude-looking pieces) must pass,
   rude ones (also spaced out or with look-alike letters) must become "Scientist". */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanName, isRude, nameKey, tidy } from "../lib/names.js";

const REAL = `Aarav Vivaan Aditya Kshitij Ananya Diya Anal Anala Shital Ashit Dikshit Harshit Harshita Shitij Shitanshu Kutti
  Dickson Anushka Anusha Anushree Assam Assia Hassan Nishita Ishita Akshita Parikshit Fakir Lodha Randhir Kamini Suhas Sexton
  Pappu Chotu Basu Muthu Dhruv Raghav Sakshi Fatima Ayesha Mohammed Gurpreet Simran Tanvi Hans Pushpa Mishti Bhosale Chutki
  Sushant Mukesh Titus Hasina Cassandra Shyam Ayush Piyush Ankush Ashish Harsh Tushar Yash Kunal Pranav Ritika Jiya Kavya`.split(/\s+/);
const RUDE = ["fuck", "f u c k", "f.u.c.k", "fvck", "sh1t", "b1tch", "bitch", "asshole", "dick", "penis", "Pussy", "nazi",
  "chutiya", "ch.utiya", "madarchod", "bhenchod", "gandu", "randi", "kamina", "Lund", "Harshit fuck"];

test("real names pass", () => {
  for (const n of REAL) assert.equal(isRude(tidy(n)), false, n);
});
test("rude names are caught", () => {
  for (const n of RUDE) assert.equal(isRude(tidy(n)), true, n);
});
test("names are tidied: letters, numbers, spaces, max 12, capital first", () => {
  assert.equal(tidy("  aarav   <b>k</b>  "), "Aarav bkb");
  assert.equal(tidy("abcdefghijklmnop"), "Abcdefghijkl");
  assert.equal(tidy("😀🎉"), "");
});
test("rude, empty and blocked names become Scientist", async () => {
  assert.equal(await cleanName("fuck"), "Scientist");
  assert.equal(await cleanName("   "), "Scientist");
  assert.equal(await cleanName("L.u c-ky", async k => k === "lucky"), "Scientist");
  assert.equal(await cleanName("diya"), "Diya");
  assert.equal(nameKey("L.u c-ky"), "lucky");
});
