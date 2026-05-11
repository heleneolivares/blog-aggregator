import { setUser, readConfig } from "./config.js";

export type CommandHandler = (cmdName: string, ...args: string[]) => void;

export function handlerLogin (cmdName: string, ...args: string[]) {
    if (args.length < 1) {
        throw new Error("Login requires a username")
    }
    const cfg = readConfig();
    setUser(cfg, args[0]);
    console.log(`Logged in as ${args[0]}`);
}
export type CommandsRegistry = Record<string, CommandHandler>;

export function registerCommand(registry: CommandsRegistry, cmdName: string, handler: CommandHandler) {
    registry[cmdName] = handler;
}
export function runCommand(registry: CommandsRegistry, cmdName: string, ...args:string[]) {
    const handler = registry[cmdName];
    if (!handler) {
        throw new Error(`command ${cmdName} not found`);
    } handler (cmdName, ...args);
}