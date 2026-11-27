BATTLE CHESS — MILESTONE 7 (multiplayer preview)
Merge src/ and server/ into the existing Vite project. Keep package.json and package-lock.json.
From the project directory run npm run build, then node server/index.mjs.
Open http://localhost:3001. For LAN players, use the host's IPv4 address and port 3001.
Allow Node.js through the Windows firewall for private networks if required.
Create a room on one browser, join using its code in another. The server validates moves;
both clients must finish animations before the next move. Refresh in the same tab resumes the room.
Room state is in memory; server restart loses all games. Rooms expire after 24 hours of inactivity.
To deploy online use a persistent Node hosting service, with build command npm ci && npm run build
and start command node server/index.mjs. The server respects the PORT environment variable.
No separate frontend hosting is needed. Use HTTPS from the hosting provider. This is a prototype,
not a hardened public service. No user accounts or database. No AI mode yet.
