let ws = null;
let map = null;
let sourceMarker = null;
let destMarker = null;
let driverMarker = null;

let directionsRenderer = null; // draw the route
let directionsService = null; // calculate the route

let prevPos = null;
let animationFrameId = null;

function connectUser() {
    ws = new WebSocket("ws://localhost:3000")

    ws.onopen = () => {
        if(window.onWsOpen) window.onWsOpen();
        console.log("WebSocket connection established");
        ws.send(JSON.stringify({
            type: 'join',
            role: 'user'
        }))
        document.getElementById('status').innerText = "Connected"
        document.getElementById('status').className = "status-connected"
    }

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        console.log(message)
        if(message.type === 'init'){
            console.log(`${message.role} connected with id: ${message.Id}`)
        }
        if(message.type === 'trip_assigned'){
            console.log(`Trip assigned to ${message.driverId} with ${message.tripId}`)
        }
        if(message.type === 'location_update'){
            console.log(`received location updates: ${message}`);
            const { lat, lng } = message.currentPosition;
            placeDriver({ lat, lng });  
        }
        if(message.type === 'trip_completed'){
            console.log("trip completed: ", message.tripId);
        }
    }

    ws.onclose = () => {
        console.log("WebSocket connection closed for user");
        document.getElementById('status').innerText = "Disconnected"
        document.getElementById('status').className = "status-disconnected"
    }
    ws.onerror = () => {
        console.log(`Error in web socket server`)
    }
}
function disconnectUser(){
    if(ws){
        ws.close();
    }
}

function startSimulation(source, destination){
    if(ws && ws.readyState === WebSocket.OPEN){
        ws.send(JSON.stringify({
            type: 'create_trip',
            source: source,
            destination: destination
        }))
    }
}

function placeMarker(type, coordinates){
    const options = {
        position: coordinates, 
        map: map,
    }

    if(type === "source"){
        if(sourceMarker){
            sourceMarker.setMap(null);
        }
        sourceMarker = new google.maps.Marker({
            ...options,
            icon: {
                url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png'
            },
            title: 'Pickup',
            label: 'A'
        });
        map.panTo(coordinates);
    }
    else{
        if(destMarker){
            destMarker.setMap(null);
        }
        destMarker = new google.maps.Marker({
            ...options,
            icon:{
                url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png'
            },
            title: 'Drop location',
            label: 'B'
        });
        map.panTo(coordinates);
    }
    
}

function drawRoute(source, destination){
    if(!source || !destination){
        console.log(`Enter source and destination to draw route`);
        return;
    }
    const request = {
        origin: source,
        destination: destination,
        travelMode: google.maps.TravelMode.DRIVING
    };
    directionsService.route(request, (result, status) => {
        if(status === google.maps.DirectionsStatus.OK){
            directionsRenderer.setDirections(result);
        }
    })
}

function placeDriver(newPosition){
    if(!driverMarker){
        driverMarker = new google.maps.Marker({
            position: newPosition, 
            map: map, 
            title: 'driver', 
            icon: {
                path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                scale: 5, 
                strokeColor: '#4285F4'
            }
        })
        prevPos = newPosition;
        return;
    }
    animateDriver(prevPos, newPosition);
    prevPos = newPosition
}

function animateDriver(prevPos, newPosition){
    if(animationFrameId){
        cancelAnimationFrame(animationFrameId);
    }
    const duration = 800;
    const start = performance.now();

    function animate(time){
        const elapsed = time - start;
        const progress = Math.min(elapsed / duration, 1);

        const lat = prevPos.lat() + (newPosition.lat() - prevPos.lat()) * progress;
        const lng = prevPos.lng() + (newPosition.lng() - prevPos.lng()) * progress;

        driverMarker.setPosition({lat, lng});
        if(progress < 1){
            animationFrameId = requestAnimationFrame(animate);
        }
    }
    animationFrameId = requestAnimationFrame(animate);
}
