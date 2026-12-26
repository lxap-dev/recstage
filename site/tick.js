// Timers in a worker keep running while this tab is in the background, which is where it is during a recording.
setInterval(() => postMessage(0), 1000 / 30);
