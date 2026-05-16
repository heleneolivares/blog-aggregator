import { db } from '../index.js';
import { feedFollows, feeds, users } from '../schema.js';
import { eq } from 'drizzle-orm';

export async function createFeed(name: string, url: string, userId: string) {
    const [result] = await db.insert(feeds).values({
        name: name,
        url: url,
        userId: userId,
    }).returning();
    return result;
}
export async function getFeeds() {
    const result = await db.query.feeds.findMany({
        with: {
            user: true
        }
    });
    return result;
}
export async function createFeedFollow(userId: string, feedId: string) {
    const [newFeedFollow] = await db.insert(feedFollows).values({
        userId,
        feedId
    }) .returning();
    const result = await db.select({
        id: feedFollows.id,
        createdAt: feedFollows.created_at,
        updatedAt: feedFollows.updated_at,
        userId: feedFollows.userId,
        feedId: feedFollows.feedId,
        feedName: feeds.name,
        userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .where(eq(feedFollows.id, newFeedFollow.id));
    return result[0];

}
export async function getFeedByUrl(url: string) {
    return await db.query.feeds.findFirst({
        where: (feeds, { eq }) => eq(feeds.url, url)
    });
}

export async function getFeedFollowsForUser(userId: string) {
    return await db.select({
        id:feedFollows.id,
        createdAt:feedFollows.created_at,
        updatedAt:feedFollows.updated_at,
        userId:feedFollows.userId,
        feedId:feedFollows.feedId,
        feedName: feeds.name,
        userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .where(eq(feedFollows.userId, userId));
}
export async function deleteFeedFollow(userId: string, feedUrl: string) {
    const feed = await getFeedByUrl(feedUrl);
    if (!feed) {
        throw new Error (`Feed not found: ${feedUrl}`);
    }
    await db.delete(feedFollows).where(eq(feedFollows.userId, userId) && eq(feedFollows.feedId, feed.id));
}
export async function markFeedFetched(feedId: string) {
    await db.update(feeds)
    .set({
        lastFetchedAt: new Date(),
    })
    .where(eq(feeds.id, feedId));
}
export async function getNextFeedToFetch() {
    return await db.query.feeds.findFirst({
        orderBy: (feeds, { sql }) => [sql`${feeds.lastFetchedAt} ASC NULLS FIRST`],
    });
}