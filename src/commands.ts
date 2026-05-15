import { read } from "node:fs";
import { setUser, readConfig } from "./config.js";
import { createUser, getUserByName, getUsers, resetUsersTable } from "./lib/db/queries/users.js"
import { fetchFeed } from "./lib/rss.js";
import { createFeed, getFeeds } from "./lib/db/queries/feeds.js";
import { Feed, User } from "./lib/db/schema.js";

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
export async function handlerAgg (cmdName: string, ...args: string[]) {
    const feed = await fetchFeed("https://www.wagslane.dev/index.xml");
    console.log(JSON.stringify(feed, null, 2));
}
export async function handlerAddFeed (cmdName: string, ...args: string[]) {
    if (args.length < 2) {
        throw new Error("Add feed requires a name and a url");
    }
    const cfg = readConfig();
    const user = await getUserByName(cfg.currentUserName!);
    if (!user) {
        throw new Error("User not found");
    }
    const feed = await createFeed(args[0], args[1], user.id);
    console.log(`Feed created!`);
    printFeed(feed, user);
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