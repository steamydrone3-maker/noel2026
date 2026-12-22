import { QUESTION_COUNT } from "../content/book";

if (QUESTION_COUNT !== 160) {
  throw new Error(`QUESTION_COUNT attendu: 160, reçu: ${QUESTION_COUNT}`);
}

console.log(`✓ QUESTION_COUNT = ${QUESTION_COUNT}`);
