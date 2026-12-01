import test from "node:test"
import assert from "node:assert/strict"
import { phases, statuses, stories } from "./stories.js"

const statusIds = new Set(statuses.map((status) => status.id))
const phaseIds = new Set(phases.map((phase) => phase.id))

test("stories have unique ids and a real phase and status", () => {
  const ids = new Set()
  for (const story of stories) {
    assert.equal(ids.has(story.id), false, story.id)
    ids.add(story.id)
    assert.equal(phaseIds.has(story.phase), true, story.id)
    assert.equal(statusIds.has(story.status), true, story.id)
    assert.match(story.id, /^OF-\d{2}$/)
    assert.ok(story.title.length > 0)
    assert.ok(story.as.length > 0)
    assert.ok(story.want.length > 0)
    assert.ok(story.so.length > 0)
    assert.ok(story.acceptance.length > 0)
    assert.match(story.req, /^R\d+/)
  }
})

test("the Now column is the recommended next slice", () => {
  const now = stories.filter((story) => story.status === "now").map((story) => story.id)
  assert.deepEqual(now, ["OF-11", "OF-12", "OF-13", "OF-14"])
})
