import { registerCommand, runCommand, handlerLogin, CommandsRegistry, handlerRegister, handlerResetUsers, handlerUsers, handlerAgg } from "./commands.js";

async function main() {
  const registry: CommandsRegistry = {};
  registerCommand(registry, "login", handlerLogin);
  registerCommand(registry, "register", handlerRegister);
  registerCommand(registry, "reset", handlerResetUsers);
  registerCommand(registry, "users", handlerUsers);
  registerCommand(registry, "agg", handlerAgg);
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error("No command provided");
    process.exit(1);
  }
  const cmdName = args[0];
  const cmdArgs = args.slice(1);
  try {
    await runCommand(registry, cmdName, ...cmdArgs);
  } catch (err) {
    if (err instanceof Error) {
      console.error(err.message);
    } else {
      console.error(err);
    } 
    process.exit(1);
  }
  process.exit(0);
}

main();