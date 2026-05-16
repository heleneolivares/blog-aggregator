import { db } from '../index.js';
import { feedFollows, posts } from '../schema.js';
import { eq } from 'drizzle-orm';

export async function createPost(post: {
    title: string,
    url: string,
    description?: string,
    publishedAt?: Date;
    feedId: string;
}) {
    try {
        const [result] = await db.insert(posts).values(post).returning();
        return result;
    } catch (err) {
        console.log("Error saving post:", err);
        return null;
    }
}
export async function getPostsForUser(userId: string, limit: number = 2) {
    return await db.query.posts.findMany({
        where: (posts, { inArray }) => inArray(posts.feedId, db.select({
            id: feedFollows.feedId })
            .from(feedFollows)
            .where(eq(feedFollows.userId, userId))
    ),
    orderBy: (posts, { desc }) => [desc(posts.publishedAt)],
    limit: limit,
    });
}