import { read } from "node:fs";
import { setUser, readConfig } from "./config.js";
import { createUser, getUserByName, getUsers, resetUsersTable } from "./lib/db/queries/users.js"
import { fetchFeed } from "./lib/rss.js";
import { createFeed, createFeedFollow, deleteFeedFollow, getFeedByUrl, getFeedFollowsForUser, getFeeds, getNextFeedToFetch, markFeedFetched } from "./lib/db/queries/feeds.js";
import { Feed, User } from "./lib/db/schema.js";
import { createPost, getPostsForUser } from "./lib/db/queries/posts.js";

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

export async function handlerLogin (cmdName: string, ...args: string[]) {
    if (args.length < 1) {
        throw new Error("Login requires a username")
    }
    const existingUser = await getUserByName(args[0]);
    if (!existingUser) {
        throw new Error(`User ${args[0]} does not exist`);
    }
    const cfg = readConfig();
    setUser(cfg, args[0]);
    console.log(`Logged in as ${args[0]}`);
}
export type CommandsRegistry = Record<string, CommandHandler>;

export function registerCommand(registry: CommandsRegistry, cmdName: string, handler: CommandHandler) {
    registry[cmdName] = handler;
}
export async function runCommand(registry: CommandsRegistry, cmdName: string, ...args:string[]) {
    const handler = registry[cmdName];
    if (!handler) {
        throw new Error(`command ${cmdName} not found`);
    } 
    await handler (cmdName, ...args);
}
export async function handlerRegister (cmdName: string, ...args: string[]) {
    if(args.length < 1) {
        throw new Error("Register requires an username")
    } 
    const existingUser = await getUserByName(args[0]);
    if (existingUser) {
        throw new Error(`User ${args[0]} already exists`);
    }
    const newUser = await createUser(args[0]);
    const cfg = readConfig();
    setUser(cfg, args[0]);
    console.log(`User ${args[0]} registered and logged in`);
    console.log(newUser);
}
export async function handlerResetUsers(cmdName: string, ...args: string[]) {
    await resetUsersTable();
    console.log("Users table reset");
}
export async function handlerUsers(cmdName: string, ...args: string[]) {
    const users = await getUsers();
    const cfg = readConfig();
    for(const user of users) {
        if (user.name === cfg.currentUserName) {
            console.log(`* ${user.name} (current)`);
        } else {
            console.log(`* ${user.name}`);
        }
    }
}
function parseDuration(durationStr: string): number {
    const regex = /^(\d+)(ms|s|m|h)$/;
    const match = durationStr.match(regex);
    if (!match) {
        throw new Error(`Invalid duration format: ${durationStr}`);
    }
    const value = parseInt(match[1]);
    const unit = match[2];
    switch (unit) {
        case "ms": return value;
        case "s": return value * 1000;
        case "m": return value * 60 * 1000;
        case "h": return value * 60 * 60 * 1000;
        default: throw new Error(`Invalid time unit: ${unit}`);
    }
}


export async function handlerAgg (cmdName: string, ...args: string[]) {
    if( args.length < 1) {
        throw new Error("agg requires a time between fetches");
    }
    const timeBetweenRequests = parseDuration(args[0]);
    console.log(`Collecting feeds every ${args[0]}`);
    await scrapeFeeds();

    const interval = setInterval(async () => {
        await scrapeFeeds().catch(console.error);
    }, timeBetweenRequests);

    await new Promise<void>((resolve) => {
        process.on("SIGINT", () => {
            console.log("shutting down feed aggregator...");
            clearInterval(interval);
            resolve();
        })
    })

    const feed = await fetchFeed("https://www.wagslane.dev/index.xml");
    console.log(JSON.stringify(feed, null, 2));
}
export async function handlerAddFeed (cmdName: string, user: User, ...args: string[]) {
    if (args.length < 2) {
        throw new Error("Add feed requires a name and a url");
    }
    const feed = await createFeed(args[0], args[1], user.id);
    const feedFollow = await createFeedFollow(user.id, feed.id);
    console.log(`Feed created!`);
    console.log(`* Feed: ${feedFollow.feedName}`);
    console.log(`* User: ${feedFollow.userName}`);

}
function printFeed(feed: Feed, user: User) {
    console.log(`* ID: ${feed.id}`);
    console.log(`  Name: ${feed.name}`);
    console.log(`  URL: ${feed.url}`);
    console.log(`  User: ${user.name}`);
}
export async function handlerFeeds(cmdName: string, ...args: string[]) {
    const feeds = await getFeeds();
    for (const feed of feeds) {
        console.log(`* Name: ${feed.name}`);
        console.log(`  URL: ${feed.url}`);
        console.log(`  User: ${feed.user.name}`);
        console.log(`---`);
    }
}
export async function handlerFollow(cmdName: string, user: User, ...args: string[]) {
    if (args.length < 1) {
        throw new Error ("follow requieres a url");
    }
    const feed = await getFeedByUrl(args[0]);
    if (!feed) {
        throw new Error("Feed not found");
    }
    const feedFollow = await createFeedFollow(user.id, feed.id);
    console.log(`* Feed: ${feedFollow.feedName}`);
    console.log(`* User: ${feedFollow.userName}`);
}
export async function handlerFollowing(cmdName: string, user: User, ...args: string[]) {
    const feedFollows = await getFeedFollowsForUser(user.id);
    if (feedFollows.length === 0) {
        console.log("You are not following any feeds");
        return;
    }
    for(const follow of feedFollows) {
        console.log(`* ${follow.feedName}`);
    }
}
type UserCommandHandler = (
    cmdName: string,
    user: User,
    ...args: string[]
) => Promise<void>;
export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
    return async (cmdName: string, ...args: string[]) => {
        const cfg = readConfig();
        const user = await getUserByName(cfg.currentUserName!);
        if (!user) {
            throw new Error(`User ${cfg.currentUserName} not found`);
        }
        await handler(cmdName, user, ...args);
    };
}

export async function handlerUnfollow(cmdName: string, user: User, ...args: string[]) {
    if(args.length < 1) {
        throw new Error ("unfollow requires a url");
    }
    await deleteFeedFollow(user.id, args[0]);
    console.log(`Unfollowed ${args[0]}`);
}
async function scrapeFeeds() {
    const feed = await getNextFeedToFetch();
    if(!feed) {
        console.log("No feeds to fetch");
        return;
    }
    await markFeedFetched(feed.id);
    const rssFeed = await fetchFeed(feed.url);
    console.log(`Fetching feed: ${feed.name}`);
    for (const item of rssFeed.channel.item) {
        let publishedAt: Date | undefined;
        if (item.pubDate) {
            publishedAt = new Date (item.pubDate);
        }
        await createPost({
            title: item.title,
            url: item.link,
            description: item.description,
            publishedAt,
            feedId: feed.id,
        });
    }
    console.log(`Saved posts from ${feed.name}`);
}
export async function handlerBrowse(cmdName: string, user: User, ...args: string[]) {
    const limit = args.length > 0 ? parseInt(args[0]) : 2;
    const posts = await getPostsForUser(user.id, limit);
    for (const post of posts) {
        console.log(`* ${post.title}`);
        console.log(` ${post.url}`);
        console.log(`${post.publishedAt}`);
        console.log(`---`);
    }
}