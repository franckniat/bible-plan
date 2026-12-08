import type { SyncRecord } from "@workspace/sync"
import { describe, expect, it } from "vitest"

import { syncAccess } from "./sync-records"

const ids = {
  myPlan: "0199f3a2-7c41-7b2e-9f10-3c5d8e6a4b01",
  groupPlan: "0199f3a2-7c41-7b2e-9f10-3c5d8e6a4b02",
  myDay: "0199f3a2-7c41-7b2e-9f10-3c5d8e6a4b11",
  groupDay: "0199f3a2-7c41-7b2e-9f10-3c5d8e6a4b12",
  myReading: "0199f3a2-7c41-7b2e-9f10-3c5d8e6a4b21",
  groupReading: "0199f3a2-7c41-7b2e-9f10-3c5d8e6a4b22",
}

type Where = {
  id: { in: string[] }
  planId?: { not: string }
  day?: { planId: { not: string } }
}

/** Days and readings already stored, as the plan's rule counts them. */
function fakeDb(
  days: { id: string; planId: string }[],
  readings: { id: string; planId: string }[]
) {
  const count =
    (rows: { id: string; planId: string }[]) =>
    async ({ where }: { where: Where }) => {
      const not = where.planId?.not ?? where.day?.planId.not
      return rows.filter(
        (row) => where.id.in.includes(row.id) && row.planId !== not
      ).length
    }
  return {
    planDay: { count: count(days) },
    planReading: { count: count(readings) },
  } as never
}

const plan = (dayId: string, readingId: string): SyncRecord<"readingPlan"> =>
  ({
    id: ids.myPlan,
    title: "Jean",
    templateKey: null,
    startDate: "2026-12-01",
    endDate: "2026-12-01",
    activeWeekdays: [0, 1, 2, 3, 4, 5, 6],
    tracks: [],
    pace: {},
    totalDays: 1,
    totalVerses: 51,
    totalReadings: 1,
    catchUpStrategy: "SPREAD",
    groupId: null,
    updatedAt: "2026-12-01T08:00:00.000Z",
    days: [
      {
        id: dayId,
        dayNumber: 1,
        date: "2026-12-01",
        verses: 51,
        readings: [
          {
            id: readingId,
            position: 0,
            book: "John",
            startChapter: 1,
            startVerse: null,
            endChapter: 1,
            endVerse: null,
            verses: 51,
          },
        ],
      },
    ],
  }) as unknown as SyncRecord<"readingPlan">

describe("readingPlan sync rule", () => {
  const stored = fakeDb(
    [
      { id: ids.myDay, planId: ids.myPlan },
      { id: ids.groupDay, planId: ids.groupPlan },
    ],
    [
      { id: ids.myReading, planId: ids.myPlan },
      { id: ids.groupReading, planId: ids.groupPlan },
    ]
  )
  const allowed = (record: SyncRecord<"readingPlan">) =>
    syncAccess.readingPlan.allowed(stored, "user-me", record, null)

  it("lets a plan keep or add its own days and readings", async () => {
    expect(await allowed(plan(ids.myDay, ids.myReading))).toBe(true)
  })

  it("refuses a day of another plan", async () => {
    expect(await allowed(plan(ids.groupDay, ids.myReading))).toBe(false)
  })

  it("refuses a reading of another plan", async () => {
    expect(await allowed(plan(ids.myDay, ids.groupReading))).toBe(false)
  })
})
