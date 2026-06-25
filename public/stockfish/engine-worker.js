self.importScripts('./stockfish.js');

let engine = null;
const queue = [];

function send(command) {
  if (engine) {
    engine.postMessage(command);
  } else {
    queue.push(command);
  }
}

Stockfish().then((instance) => {
  engine = instance;
  engine.addMessageListener((line) => {
    self.postMessage(line);
  });

  while (queue.length > 0) {
    engine.postMessage(queue.shift());
  }
}).catch((error) => {
  self.postMessage({
    type: 'error',
    message: error instanceof Error ? error.message : String(error),
  });
});

self.onmessage = (event) => {
  send(event.data);
};
