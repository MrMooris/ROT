// Settings of the online co-op. Normally there is nothing to change here.

// Connection service: when empty, the free public PeerJS server helps the players find each other.
// For your own PeerServer, for example: {host:'peer.example.com', port:443, path:'/', secure:true}
export const SERVER = {};

// If a direct connection fails for someone, you can add your own TURN server here, for example:
// [{urls:'stun:stun.l.google.com:19302'}, {urls:'turn:turn.example.com:3478', username:'name', credential:'password'}]
export const ICE = [];
