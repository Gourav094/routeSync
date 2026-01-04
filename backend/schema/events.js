const EVENT_TYPE = {
    JOIN: 'join',
    INIT: 'init',
    CREATE_TRIP: 'create_trip',
    START_TRIP: 'start_trip',
    TRIP_COMPLETED: 'trip_completed',
    TRIP_ASSIGNED: 'trip_assigned',
    TRIP_FAILED: 'trip_failed',
    LOCATION_UPDATE: 'location_update',
    DRIVER_UNAVAIlABLE: 'driver_unavailable'
}
module.exports = {EVENT_TYPE} ;
/*
JOIN 
- role : driver | user
- id: string

Create Trip -> event from frontend to sockets
- source
- destination

Start trip -> event from socket to frontend and driver
- trip_id
- source
- destination
- timestamp 

Trip Completed -> event from driver to socket
- trip_id
- timestamp

locaiton update -> event from driver to socket
- trip_id
- lat, longitude

trip failed -> event from driver to socket
- trip_id
- reason
*/

// web socket ready state
// CONNECTING = 0 (still opening)
// OPEN = 1       (ready to send)
// CLOSING = 2    (closing in progress)
// CLOSED = 3     (closed)



// round robin for drivers selection based on availability 
// calculate coordinates