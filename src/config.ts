import fs from "fs";
import path from "path";
import os from "os";

export type Config = { 
    dbUrl: string;
    currentUserName ?: string;
}
function getConfigFilePath(): string {
    return path.join(os.homedir(), ".gatorconfig.json");
}
function writeConfig(config: Config): void {
    const data = JSON.stringify({
        db_url: config.dbUrl,
        current_user_name: config.currentUserName
    })
    const filePath = getConfigFilePath();
    fs.writeFileSync(filePath, data, "utf-8");
}
 function validateConfig(rawConfig: any): Config{
    if (typeof rawConfig.db_url !== "string") {
        throw new Error("El archivo config no tiene db_url")
    }
    return {
        dbUrl: rawConfig.db_url,
        currentUserName: rawConfig.current_user_name
    }
 }
export function readConfig(): Config {
    const filePath = getConfigFilePath();
    const data = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(data);
    return validateConfig(parsed);
}

export function setUser(config: Config, username: string): void {
    config.currentUserName = username;
    writeConfig(config);
}