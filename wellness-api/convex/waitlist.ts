import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";

// Adds an email once. A second signup with the same email changes nothing.
export const join = internalMutation({
  args: { email: v.string(), source: v.optional(v.string()), referrer: v.optional(v.string()) },
  handler: async (ctx, { email, source, referrer }) => {
    const clean = email.trim().toLowerCase();
    const existing = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", clean))
      .unique();
    if (existing) return { status: "already" as const };
    await ctx.db.insert("waitlist", { email: clean, source, referrer, createdAt: Date.now() });
    return { status: "added" as const };
  },
});

// Signup count, for the dashboard.
export const count = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("waitlist").collect()).length,
});

// Removes one email. Internal only: run from the CLI to clean test rows.
export const remove = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const row = await ctx.db
      .query("waitlist")
      .withIndex("by_email", (q) => q.eq("email", email.trim().toLowerCase()))
      .unique();
    if (!row) return { status: "missing" as const };
    await ctx.db.delete(row._id);
    return { status: "removed" as const };
  },
});
