import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * The data behind /wellness/exp0: one live table, `bio`.
 *
 * Every other table is retired: Overlap (users, sessions, meetings,
 * participants, feedback), Founder City (towers) and x.jeremylasne.com
 * (xDays, xBrain, xIdeas, xFacts). Nothing reads or writes them. They stay
 * declared so a deploy keeps their old rows valid; empty them in the Convex
 * dashboard, then delete them from here.
 */
export default defineSchema({
  users: defineTable({
    email: v.string(),
    name: v.string(),
    createdAt: v.number(),

    /* Your answer, given once. Optional because a user exists from the
       moment Google vouches for them, which is before they have said
       anything about their day. setupAt is how we know they have. */
    tz: v.optional(v.string()),
    startHour: v.optional(v.number()),
    endHour: v.optional(v.number()),
    /* A working day is allowed to be two stretches — a morning here and an
       evening that catches somebody else's morning. Absent means one. */
    startHour2: v.optional(v.number()),
    endHour2: v.optional(v.number()),
    weekends: v.optional(v.boolean()),
    sleepStart: v.optional(v.number()),
    sleepEnd: v.optional(v.number()),
    setupAt: v.optional(v.number()),

    /* Your booking link. One handle, permanent, and the only thing anybody
       needs to take an hour off you: /overlap/book/#jeremy */
    handle: v.optional(v.string()),
    /* The three numbers that make a public link usable rather than a way
       for strangers to appear in your morning. */
    minNoticeMin: v.optional(v.number()),
    windowDays: v.optional(v.number()),
    bufferMin: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_handle", ["handle"]),

  /* opaque session tokens, checked on every call */
  sessions: defineTable({
    userId: v.id("users"),
    token: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
  }).index("by_token", ["token"]),

  meetings: defineTable({
    ownerId: v.id("users"),
    title: v.string(),
    durationMin: v.number(),
    invite: v.string(),
    createdAt: v.number(),
    /* set the moment somebody presses Create event */
    startsAt: v.optional(v.number()),
    bookedBy: v.optional(v.id("users")),
    bookedAt: v.optional(v.number()),
    /* "team" is the one everybody answers; "call" is the one somebody took
       off your booking link. A call is booked the moment it exists. */
    kind: v.optional(v.string()),
  })
    .index("by_invite", ["invite"])
    .index("by_owner", ["ownerId"]),

  participants: defineTable({
    meetingId: v.id("meetings"),
    userId: v.id("users"),
    name: v.string(),
    email: v.string(),
    tz: v.string(),
    startHour: v.number(),
    endHour: v.number(),
    startHour2: v.optional(v.number()),
    endHour2: v.optional(v.number()),
    weekends: v.boolean(),
    sleepStart: v.number(),
    sleepEnd: v.number(),
    /* hours carved out or given back by hand, as instants */
    overrides: v.optional(v.array(v.object({ ts: v.number(), free: v.boolean() }))),
    /* hours their calendar says are already taken */
    busy: v.optional(v.array(v.number())),
    /* when the calendar was last read, 0 for never */
    gcal: v.optional(v.number()),
    /* which calendar said so — "google" or "outlook" — and the stretch of
       days it was actually asked about. A reading covers the week it was
       taken for and no other, and a row nobody read is a row that will
       happily show free at an hour that is already gone. */
    cal: v.optional(v.string()),
    calFrom: v.optional(v.number()),
    calTo: v.optional(v.number()),
    joinedAt: v.number(),
  })
    .index("by_meeting", ["meetingId"])
    .index("by_user", ["userId"])
    .index("by_meeting_user", ["meetingId", "userId"]),

  /* Founder City — one tower per app. The RevenueCat key is kept here so
     the daily pull can refresh the numbers; it is never returned to a page.
     Only Charts metrics read keys are expected: nothing else is asked of it. */
  towers: defineTable({
    name: v.string(),
    tag: v.string(),
    founders: v.array(v.string()),
    ios: v.optional(v.string()),
    play: v.optional(v.string()),
    anonFounder: v.boolean(),
    anonApp: v.boolean(),
    seed: v.number(),
    /* 16x16 pixel logo as a data URL, about a kilobyte */
    logo: v.optional(v.string()),
    /* absent on the demo tower, which is never refreshed */
    rcKey: v.optional(v.string()),
    rcProject: v.string(),
    users: v.number(),
    trials: v.number(),
    subs: v.number(),
    mrr: v.number(),
    rev28: v.number(),
    newCustomers: v.number(),
    currency: v.string(),
    /* one row per daily pull, newest last, thirty kept */
    history: v.array(v.object({ at: v.number(), users: v.number(), trials: v.number(), subs: v.number(), mrr: v.number() })),
    createdAt: v.number(),
    refreshedAt: v.number(),
    /* set when a pull failed, cleared when one succeeds */
    error: v.optional(v.string()),
  }),

  feedback: defineTable({
    text: v.string(),
    wants: v.array(v.string()),
    email: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    createdAt: v.number(),
  }),

  /* jeremylasne.com/wellness/exp0 — one document, the numbers on the page. Written
     only with the passphrase in BIO_PASSPHRASE; what it may contain is
     decided in wellness/exp0/spec.js, which the page imports too. */
  bio: defineTable({
    key: v.string(),
    /* kept from an earlier shape; nothing writes it now */
    values: v.optional(v.record(v.string(), v.number())),
    /* One entry per logged day, keyed YYYY-MM-DD: intake, the sport
       sessions, sleep, what the watch observed, and a note. Which
       ids may appear and what range each may take is decided by `clean`
       in wellness/exp0/spec.js, which the page imports too, so the field list lives
       in one file and this only says what a value may be.

       The union is tolerance, not a shape anything writes. A deploy
       validates every document in the table, and the habit log written
       before this one still sits here under its own key, nesting one
       level differently. `clean` never produces these, and `bio.save`
       still refuses them at the door. */
    log: v.record(
      v.string(),
      v.union(
        v.record(
          v.string(),
          v.union(
            v.float64(),
            v.boolean(),
            v.string(),
            v.record(v.string(), v.union(v.float64(), v.boolean(), v.string())),
            /* the day's sport sessions: a sport, start, end, kcal, how hard (1-3) */
            v.array(v.object({ s: v.string(), t: v.optional(v.float64()), e: v.optional(v.float64()), k: v.optional(v.float64()), i: v.optional(v.float64()) })),
            /* the day's cups and meals: start, end, and a meal's calories */
            v.array(v.object({ t: v.optional(v.float64()), e: v.optional(v.float64()), k: v.optional(v.float64()) })),
          ),
        ),
        v.float64(),
        v.boolean(),
        v.string(),
      ),
    ),
    /* the page's local date at the last save */
    today: v.string(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  /* jeremylasne.com/wellness: one document per day. The night that ended
     that morning and the day's sport sessions; what each may hold is
     decided by `cleanDay` in wellness/spec.js. */
  days: defineTable({
    day: v.string(),
    sleep: v.optional(v.object({
      /* the watch's sleep score and readiness: kept on the first days,
         nothing writes them now */
      score: v.optional(v.float64()),
      ready: v.optional(v.float64()),
      hrv: v.optional(v.float64()),
      rhr: v.optional(v.float64()),
      min: v.optional(v.float64()),
      /* minutes of deep and REM sleep */
      deep: v.optional(v.float64()),
      rem: v.optional(v.float64()),
      bed: v.optional(v.float64()),
      wake: v.optional(v.float64()),
    })),
    sessions: v.optional(v.array(v.object({
      s: v.string(),
      f: v.optional(v.string()),
      t: v.optional(v.float64()),
      e: v.optional(v.float64()),
      hr: v.optional(v.float64()),
      /* how long in minutes, peak heart rate, and the effort felt from 1 to 5 */
      d: v.optional(v.float64()),
      pk: v.optional(v.float64()),
      lv: v.optional(v.float64()),
      m: v.optional(v.float64()),
      sec: v.optional(v.float64()),
      lift: v.optional(v.string()),
      /* a Gym session's exercises: a name, sets, reps and kg each */
      x: v.optional(v.array(v.object({
        n: v.string(),
        sets: v.optional(v.float64()),
        reps: v.optional(v.float64()),
        kg: v.optional(v.float64()),
      }))),
      kg: v.optional(v.float64()),
      reps: v.optional(v.float64()),
      /* a Swim session's tests: a distance in metres and a time in seconds each */
      w: v.optional(v.array(v.object({
        m: v.float64(),
        sec: v.optional(v.float64()),
      }))),
      /* the name of an Other session: padel, yoga, a hike */
      n: v.optional(v.string()),
    }))),
    /* the night was spent with my girlfriend */
    gf: v.optional(v.boolean()),
    /* a cold night: window open all night */
    cold: v.optional(v.boolean()),
    /* a dark night: shutters closed */
    dark: v.optional(v.boolean()),
    /* a night away from home, travelling */
    travel: v.optional(v.boolean()),
    /* a night at Maxime's */
    maxime: v.optional(v.boolean()),
    note: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_day", ["day"]),

  /* jeremylasne.com/wellness: my max, one document (key "max") with the
     whole list; what it may hold is decided by `cleanMaxes` in
     wellness/spec.js. */
  maxes: defineTable({
    key: v.string(),
    list: v.array(v.object({
      n: v.string(),
      d: v.optional(v.string()),
      u: v.optional(v.array(v.string())),
      reps: v.optional(v.float64()),
      kg: v.optional(v.float64()),
      m: v.optional(v.float64()),
      kmh: v.optional(v.float64()),
      sec: v.optional(v.float64()),
    })),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  /* Retired with x.jeremylasne.com: nothing reads or writes these four tables
     any more. They stay declared so a deploy keeps their rows valid; empty them
     in the Convex dashboard, then they can go from here too.
     x.jeremylasne.com — the content manager. One document per day: what
     Jeremy logged, the answers he gave the questions, whether he filled
     /wellness/exp0, and the drafts the day produced. Written only with the
     passphrase in X_PASSPHRASE; there is exactly one author. */
  xDays: defineTable({
    day: v.string(),
    /* Retired: the dashboard used to tick the /wellness/exp0 challenge. Optional, and
       nothing reads or writes it, so the days that already carry it stay valid. */
    bioDone: v.optional(v.boolean()),
    /* everything said today, oldest first. `q` is the question it answers
       when the entry came from a prompt rather than a free note. */
    entries: v.array(
      v.object({
        at: v.number(),
        slot: v.string(),
        q: v.optional(v.string()),
        text: v.string(),
      }),
    ),
    /* three X posts and one video script, written from the entries.
       `used` is ticked by hand once one has been posted or filmed. */
    drafts: v.array(
      v.object({
        at: v.number(),
        kind: v.string(),
        label: v.string(),
        body: v.string(),
        used: v.optional(v.boolean()),
      }),
    ),
    draftsAt: v.optional(v.number()),
    /* How many notes the drafts were written with from the Octopus brains.
       Absent or 0 means Octopus was not read, which the page shows. */
    draftsNotes: v.optional(v.number()),
    /* When the day was last read into the brain. Absent means never. */
    digestedAt: v.optional(v.number()),
    /* The questions on the feed. Optional because the first days were
       written before the feed existed. `beat` is which of the story's
       parts the question is after; `from` is set when the question is a
       follow-up dug out of a vague answer. */
    asks: v.optional(
      v.array(
        v.object({
          id: v.string(),
          at: v.number(),
          text: v.string(),
          beat: v.string(),
          answered: v.boolean(),
          from: v.optional(v.string()),
          /* set when the question exists to settle a contradiction in the
             brain: the slug of the concept it is about */
          concept: v.optional(v.string()),
        }),
      ),
    ),
    /* Retired: which mails had gone out. Nothing sends mail now. Optional, and
       nothing reads or writes it, so the days that already carry it stay valid. */
    mailed: v.optional(v.array(v.string())),
    updatedAt: v.number(),
  }).index("by_day", ["day"]),

  /* The brain of Jeremy. One document per concept: something he does,
     believes or has learned. `position` is what is true of him now and is
     rewritten by each digest, never appended. `evidence` is the dated
     things he actually said, newest last, twelve kept. The daily log is the
     source; this is what it has taught. */
  xBrain: defineTable({
    slug: v.string(),
    name: v.string(),
    position: v.string(),
    evidence: v.array(v.object({ day: v.string(), text: v.string() })),
    /* set when a day contradicted the old position: what changed, and the
       question that asks him which is true now. Both clear when a later
       answer settles it. */
    conflict: v.optional(v.string()),
    conflictQ: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]),

  /* A video idea and what the brain made of it: a talking structure, the
     script in the daily vlog format, the concepts it drew on, and the
     questions the brain could not answer yet. */
  xIdeas: defineTable({
    idea: v.string(),
    structure: v.string(),
    script: v.string(),
    concepts: v.array(v.string()),
    gaps: v.array(v.string()),
    /* three other angles on the same material, one click from becoming the
       next idea. Optional because the first ideas were written without. */
    angles: v.optional(v.array(v.string())),
    used: v.optional(v.boolean()),
    createdAt: v.number(),
  }),

  /* Retired. The facts sheet was a second place to keep numbers that the
     interview already pulls out of the day, so nothing reads or writes
     this now. The table stays declared because a deploy validates every
     document, and dropping a table that still holds one stops the deploy.
     Empty it in the dashboard and this can go. */
  xFacts: defineTable({
    key: v.string(),
    items: v.array(v.object({ label: v.string(), value: v.string() })),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),
  // openrate.email waitlist: one row per email.
  waitlist: defineTable({
    email: v.string(),
    source: v.optional(v.string()),
    referrer: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_email", ["email"]),
});
