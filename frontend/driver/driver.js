let driverWs = null;
let totalDuration = 20000;
let tripStartTime = 0;
let driverInterval = null;

function connectDriver() {
    driverWs = new WebSocket("ws://localhost:3000")

    driverWs.onopen = () => {
        if(window.ondriverWsOpen) window.ondriverWsOpen();
        console.log("WebSocket connection established");
        driverWs.send(JSON.stringify({
            type: 'join',
            role: 'driver'
        }))
        document.getElementById('status').innerText = "Connected"
        document.getElementById('status').className = "status-connected"
    }

    driverWs.onmessage = (event) => {
        let message;
        try{
            message = JSON.parse(event.data);
        }catch(error){
            console.log(`Error in parsing message for driver: `, error)
            return;
        }

        if(message.type === 'init'){
            console.log(`Driver connected with id: ${message.Id}`)
        }

        if(message.type === 'start_trip'){
            const source = message.source;
            const destination = message.destination;
            const tripId = message.tripId;
            console.log(`Trip started! Trip Details: ${message}`);

            // if old interval running, stop that before starting new trip
            if(driverInterval){
                clearInterval(driverInterval);
            }
            tripStartTime = Date.now();
            generateCoordinates(source, destination, tripId);
        }
    }

    driverWs.onclose = () => {
        console.log("WebSocket connection closed for driver");
        document.getElementById('status').innerText = "Disconnected"
        document.getElementById('status').className = "status-disconnected"
    }
    driverWs.onerror = () => {
        console.log(`Error in web socket server - driver`)
    }
}
function disconnectDriver(){
    if(driverWs){
        driverWs.close();
    }
}


function generateCoordinates(source, destination, tripId){
    driverInterval = setInterval(() => {
        const elapsedTime = Date.now() - tripStartTime;
        let progress = elapsedTime / totalDuration;
        progress = Math.min(progress, 1);

        const lat = source.lat + (destination.lat - source.lat) * progress;
        const lng = source.lng + (destination.lng - source.lng) * progress;
    
        if(driverWs && driverWs.readyState === WebSocket.OPEN){
            driverWs.send(JSON.stringify({
                type: 'location_update',
                currentPosition: {lat, lng},
                timestamp: Date.now(), 
                tripId: tripId
            }))
        }
        if (progress >= 1) {
            clearInterval(driverInterval);
            driverWs.send(JSON.stringify({
                type: "trip_completed",
                tripId
            }));
            console.log("Driver reached destination");
        }
        console.log(`Location update sent to server: `, lat, lng , tripId);
    }, 1400) 
}