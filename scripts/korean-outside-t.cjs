"use strict";

// Finds Korean text in a module that an English player would see: every string outside T("한국어", "English")
// that is not a record. Records stay Korean on purpose; I18n.record() translates them when they are shown.
const acorn = require("acorn");

const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
// T translates now, record() and replaceAll() handle records, remember(), kill() and showRankText() store them,
// leaderboardFunction() is given the record for a failure, Error is for developers.
const CALLS = new Set([
  "T",
  "record",
  "replaceAll",
  "remember",
  "kill",
  "captureReason",
  "showRankText",
  "leaderboardFunction",
  "Error",
]);
const RECORDS = new Set(["PIECE_RECORDS", "captureReason", "deathReason", "rankText"]);

const nameOf = (node) => node?.name ?? node?.property?.name ?? node?.key?.name;

function koreanOutsideT(source) {
  const found = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    if ((node.type === "CallExpression" || node.type === "NewExpression") && CALLS.has(nameOf(node.callee))) {
      // Its other arguments may still hold calls such as T(...); plain Korean here is a record.
      return;
    }
    // The first argument is the recorded cause of death; the other two are shown at once.
    if (node.type === "CallExpression" && nameOf(node.callee) === "capturePlayer")
      return node.arguments.slice(1).forEach(visit);
    if (node.type === "VariableDeclarator" && RECORDS.has(nameOf(node.id))) return;
    if (node.type === "AssignmentExpression" && RECORDS.has(nameOf(node.left))) return;
    if (node.type === "Property" && RECORDS.has(nameOf(node))) return;
    if (node.type === "LogicalExpression" && RECORDS.has(nameOf(node.left))) return;
    const text = node.type === "TemplateElement" ? node.value.cooked : node.type === "Literal" && node.value;
    if (typeof text === "string" && HANGUL.test(text)) found.push(text);
    Object.values(node).forEach(visit);
  };
  visit(acorn.parse(source, { ecmaVersion: "latest", sourceType: "module" }));
  return found;
}

module.exports = { HANGUL, koreanOutsideT };
