const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const { EVENT_TYPE } = require('./schema/events');

const PORT = process.env.PORT || 3000;

// server initialization
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server: server });

const drivers = new Map();
const users = new Map();    
const trips = new Map();

function handleMessage(ws, message){
    if(message.type === EVENT_TYPE.JOIN){
        const {role} = message

        const map = role === 'driver' ? drivers : users;
        const id = generateID(role, map);

        ws.role = role;
        ws.id = id;

        if(role === 'driver'){
            drivers.set(id, {
                socket: ws, 
                status: "free"
            });
        }
        else users.set(id, ws);

        ws.send(JSON.stringify({
            type: EVENT_TYPE.INIT,
            message: `${role} registered successfully with ID ${id}`,
            role: role,
            Id: id
        }))
        console.log(`${role} registered: ${id}`)
    }
    if(message.type === EVENT_TYPE.CREATE_TRIP && ws.role === 'user'){
        const routePoints = message.routePoints;

        let selectedDriverId = null;
        let selectedDriver = null
        // check in the drivers map that any driver which is free and connected
        for(const [driverId, driver] of drivers.entries()){
            if(driver.status === "free" && driver?.socket?.readyState === WebSocket.OPEN){
                selectedDriverId = driverId;
                selectedDriver = driver;
                break;
            }
        }

        if(!selectedDriver){
            console.log(`Driver is not available`)
            ws.send(JSON.stringify({
                type: EVENT_TYPE.TRIP_FAILED,
                message: "Drivers not available"
            }))
            return;
        }

        const {source, destination} = message;
        const tripId = tripID();
        
        ws.tripId = tripId;
        ws.driverId = selectedDriverId;

        drivers.set(selectedDriverId, {socket: selectedDriver.socket, status: "busy"})
        trips.set(tripId, { userId: ws.id , driverId: selectedDriverId})

        // emit event to selected driver
        selectedDriver.socket.send(JSON.stringify({
            type: EVENT_TYPE.START_TRIP,
            tripId: tripId, 
            source: source, 
            destination: destination,
            routePoints: routePoints
        }))
        // sending confimation to user
        ws.send(JSON.stringify({
            type: EVENT_TYPE.TRIP_ASSIGNED,
            message: 'trip_assigned',
            tripId: tripId,
            driverId: selectedDriverId
        }))
        console.log(`Trip started for user: ${ws.id} by driver ${selectedDriverId}`)
    }
    if(message.type === EVENT_TYPE.LOCATION_UPDATE && ws.role === 'driver'){
        const timestamp = message.timestamp;
        const currentPosition = message.currentPosition;
        const tripId = message.tripId;

        if(!tripId){
            console.log('Unexpected error occured at location update event - trip not found')
            return;
        }
        const {userId} = trips.get(tripId);
        const userWs = users.get(userId);

        if(userWs && userWs.readyState === WebSocket.OPEN){
            userWs.send(JSON.stringify({
                type: EVENT_TYPE.LOCATION_UPDATE,
                currentPosition: currentPosition,
                timestamp: timestamp,
                driverId: ws.id
            }))
        }
        console.log(`location_update emitted from server to user3`)
    }
    if(message.type === EVENT_TYPE.TRIP_COMPLETED && ws.role === 'driver'){
        const tripId = message.tripId;
        const trip = trips.get(tripId);

        if(!trip){
            return;
        }
        const userWs = users.get(trip.userId);
        
        if(userWs && userWs.readyState === WebSocket.OPEN){
            userWs.send(JSON.stringify({
                type: EVENT_TYPE.TRIP_COMPLETED,
                tripId: tripId
            }))
        }
        drivers.set(trip.driverId, {
            socket: ws,
            status: "free"
        });
        trips.delete(tripId);
        console.log("trip completed");
    }
}

function handleDisconnect(ws){
    const role = ws.role;
    const id = ws.id;
    console.log(`${role} disconnected: ${id}`);
    if(role === 'driver'){
        for (const [tripId, trip] of trips.entries()) {
            if (trip.driverId === id) {
                const userWs = users.get(trip.userId);

                if (userWs && userWs.readyState === WebSocket.OPEN) {
                    userWs.send(JSON.stringify({
                        type: EVENT_TYPE.TRIP_FAILED,
                        tripId,
                        reason: 'Driver disconnected'
                    }));
                }

                trips.delete(tripId);
                break;
            }
        }
        drivers.delete(id);
    }
    else users.delete(id);
}

wss.on('connection', (ws, req) => {
    console.log(`Client connected: `, req.socket.remoteAddress);
    console.log(`Total connection: `, wss.clients.size);

    ws.on('message', (data) => {
        const message = JSON.parse(data.toString());
        handleMessage(ws, message);
    })

    ws.on('close', () => {
        handleDisconnect(ws);
    })

    ws.on('error', (error) => {
        console.log("Error in websockets server", error.message)
    })

    ws.send(JSON.stringify({type: EVENT_TYPE.JOIN, message:  'Connected to web socket server!'}))
})

app.get("/", (req, res) => {
    res.json({
        message: "Rider simulation runnig!!"
    })
})

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
})

function generateID(role, map, length = 4){
    const prefix = role === 'driver' ? 'D' : 'U';
    let id;
    do{
        id = prefix + Math.random().toString().slice(2, length + 2);
    }while(map.has(id));

    return id;
}

function tripID(){
    let id;
    do{ 
        id = Math.random().toString().slice(2, 7);
    }while(trips.has(id))
    return id;
}