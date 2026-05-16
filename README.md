# Gator

A CLI RSS feed aggregator built with TypeScript, Node.js, and PostgreSQL.

## Prerequisites

- Node.js v18+
- PostgreSQL 16
- npm

## Setup

1. Clone the repository
2. Install dependencies: 

```bash
npm install
```
3. Create the config file at `~/.gatorconfig.json`:

```json
{
  "db_url": "postgres://username:@localhost:5432/gator?sslmode=disable"
}
```

4. Run the migrations: 

```bash
npx drizzle-kit migrate
```

## Commands

```bash

# Register an user
npm run start register <username>

# Login as a user
npm run start login <username>

# Add a feed
npm run start addfeed <name> <url>

#start aggregatin feeds (time between requests)
# it supports: ms(milliseconds), s(seconds), m(minutes), h(hours)

npm run start agg  <time_between_rqs>

#example:

npm run start agg 10s # every 10 seconds.

# Browse latest posts (optional limit, but default is 2)
npm run start browse  #show 2 posts
npm run start browse <limit> #shows <limit> posts

# example:
npm run start browse 5

# List all feeds

npm run start feeds

# List followed feeds

npm run start following

# follow a feed
npm run start follow <url>

#unfollow a feed
npm run start unfollow <url>

#list all users
npm run start users 

#reset the data base
npm run start reset
```