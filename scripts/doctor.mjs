import process from 'node:process';

const minimumNode = [22, 13, 0];
const currentNode = process.versions.node.split('.').map(Number);
const isSupported = minimumNode.every((minimum, index) => {
  const current = currentNode[index] ?? 0;
  const previousEqual = minimumNode
    .slice(0, index)
    .every((value, previousIndex) => currentNode[previousIndex] === value);
  return !previousEqual || current >= minimum;
});

if (currentNode[0] !== 22 || !isSupported) {
  console.error(
    `Node 22.13 or newer (but below 23) is required; found ${process.versions.node}.`,
  );
  process.exitCode = 1;
} else {
  console.log(`Node ${process.versions.node}: compatible`);
  console.log('Environment template: .env.example');
  console.log('MongoDB readiness: GET /api/v1/health/ready');
}
