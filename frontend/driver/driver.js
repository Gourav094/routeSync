let driverWs = null;
let driverInterval = null;

let currentTripId = null;

let routePoints = [];
let routeIndex = 0;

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
            resetSimulation();
            currentTripId = message.tripId;
            console.log(`Trip started! Trip Details: ${message}`);
            routePoints = message.routePoints;
            routeIndex = 0;
            sendGPSCoordinates(message.tripId)
        }
    }

    driverWs.onclose = () => {
        resetSimulation();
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

function sendGPSCoordinates(tripId){

    driverInterval = setInterval(() => {
        if(routeIndex >= routePoints.length){
            clearInterval(driverInterval);
            driverWs.send(JSON.stringify({
                type: 'trip_completed', 
                tripId: tripId
            }))
            console.log("Trip completed: ", tripId)
            return;
        }

        const point = routePoints[routeIndex];

        driverWs.send(JSON.stringify({
            type: 'location_update',
            currentPosition: {lat: point.lat , lng: point.lng},
            timestamp: Date.now(),
            tripId: tripId
        }))
        routeIndex += Math.random() < 0.3 ? 2 : 1;
    }, 1200);
}

function resetSimulation() {
    if (driverInterval) {
        clearInterval(driverInterval);
        driverInterval = null;
    }
    routeIndex = 0;
    routePoints = [];
}

// function fetchRoutes(source, destination, tripId){
//     const directionsService = new google.maps.DirectionsService();

//     const request = {
//         origin: source, 
//         destination: destination,
//         travelMode: google.maps.TravelMode.DRIVING
//     }

//     directionsService.route(request, (result, status) => {
//         if(status === "OK"){
//             routePoints = result.routes[0].overview_path;
//             routeIndex = 0;
//             sendGPSCoordinates(tripId);
//         }
//     })
// }