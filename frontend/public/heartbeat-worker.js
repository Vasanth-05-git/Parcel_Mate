// heartbeat-worker.js
let timerId = null;

self.onmessage = (e) => {
    if (e.data.action === 'start') {
        const interval = e.data.interval || 4000;
        if (timerId) clearInterval(timerId);
        timerId = setInterval(() => {
            self.postMessage('tick');
        }, interval);
    } else if (e.data.action === 'stop') {
        if (timerId) clearInterval(timerId);
        timerId = null;
    }
};
