import { XMLParser } from "fast-xml-parser";

type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
    const response = await fetch(feedURL, {
        headers: {
            "User-Agent": "gator"
        }
    });
    const xmlText = await response.text();
    const parser = new XMLParser({ processEntities: false });
    const parsed = parser.parse(xmlText);
    const channel = parsed.rss?.channel;
    if(!channel) {
        throw new Error("Invalid RSS feed: no channel found");
    }
    const title = channel.title;
    const link = channel.link;
    const description = channel.description;

    if (!title || !link || !description) {
        throw new Error("Invalid RSS feed: missing required fields");
    }
    let items: RSSItem[] = [];
    if (Array.isArray(channel.item)) {
        items = channel.item;
    } else if (channel.item) {
        items = [channel.item];
    }
    items = items.filter(item =>
        typeof item.title === "string" &&
        typeof item.link === "string" &&
        typeof item.description === "string" &&
        typeof item.pubDate === "string"
    );
    return {
        channel: {
            title,
            link,
            description,
            item: items
        }
    }
}