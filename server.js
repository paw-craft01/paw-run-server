const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

let rooms = {};

wss.on('connection', (ws) => {
    let roomId = null;
    let playerId = null;

    ws.on('message', (raw) => {
        try {
            const msg = JSON.parse(raw);
            switch(msg.type) {
                case 'join':
                    roomId = msg.room;
                    playerId = msg.id;
                    if (!rooms[roomId]) rooms[roomId] = new Set();
                    rooms[roomId].add(ws);
                    broadcast(roomId, {type:'join', id:playerId});
                    break;
                case 'sync':
                    broadcast(roomId, {type:'sync', id:playerId, data:msg.data}, ws);
                    break;
                case 'jump':
                    broadcast(roomId, {type:'jump', id:playerId}, ws);
                    break;
            }
        } catch(e) {}
    });

    ws.on('close', () => {
        if(!roomId || !rooms[roomId]) return;
        rooms[roomId].delete(ws);
        broadcast(roomId, {type:'leave', id:playerId});
        if(rooms[roomId].size === 0) delete rooms[roomId];
    })
})

function broadcast(roomId, data, exclude=null){
    if(!rooms[roomId]) return;
    const payload = JSON.stringify(data);
    rooms[roomId].forEach(client=>{
        if(client !== exclude && client.readyState === WebSocket.OPEN){
            client.send(payload);
        }
    })
}
