import Problem from "../../models/Problem.js";
import { PROBLEM_SEED } from "../../data/problems.seed.js";
import { generateStarterCode, generateExpectedOutput } from "./codegen.service.js";

/**
 * Upsert the curated problem bank. Idempotent — runs on every boot and
 * regenerates starter code so bank updates propagate.
 */
/**
 * The first version of the text index included `tags`, an array field. MongoDB
 * rejects every document whose array field participates in a text index, so
 * Codeforces syncs failed on insert. Creating the corrected index is not
 * enough — the old one has to be dropped or it keeps rejecting writes.
 */
async function dropLegacyTextIndex() {
  const legacyName = "title_text_description_text_tags_1";
  try {
    const indexes = await Problem.collection.indexes();
    if (!indexes.some((index) => index.name === legacyName)) return;
    await Problem.collection.dropIndex(legacyName);
    console.log("✅ Dropped legacy problem text index (it included the tags array)");
  } catch (error) {
    console.warn("⚠️ Could not drop legacy problem text index:", error.message);
  }
}

export async function seedProblemBank() {
  try {
    await dropLegacyTextIndex();

    // backfill: any problem without a source is in-house
    await Problem.updateMany({ source: { $exists: false } }, { $set: { source: "custom" } });

    let upserted = 0;
    for (const spec of PROBLEM_SEED) {
      const starterCode = generateStarterCode(spec);
      const expectedOutput = generateExpectedOutput(spec);

      await Problem.updateOne(
        { slug: spec.slug },
        {
          // in-house problems have no Codeforces identity; older rows wrote
          // an empty string, which collides with the unique sparse index
          $unset: { externalId: "" },
          $set: {
            title: spec.title,
            difficulty: spec.difficulty,
            tags: spec.tags,
            source: "custom",
            description: spec.description,
            constraints: spec.constraints,
            examples: spec.examples,
            starterCode,
            expectedOutput,
            testCases: spec.tests,
            hiddenTestCases: spec.hiddenTests || [],
            solutionApproach: spec.solutionApproach || "",
            codegen: {
              fn: spec.fn,
              params: spec.params,
              returns: spec.returns,
            },
            order: spec.order,
          },
        },
        { upsert: true }
      );
      upserted++;
    }
    const total = await Problem.countDocuments();
    console.log(`✅ Problem bank ready: ${total} problems (${upserted} upserted this boot)`);
  } catch (error) {
    console.error("⚠️ Problem bank seed failed:", error.message);
  }
}
