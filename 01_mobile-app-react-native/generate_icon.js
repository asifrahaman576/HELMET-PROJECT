const fs = require('fs');
const path = require('path');

const base64Data = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const buffer = Buffer.from(base64Data, 'base64');

fs.writeFileSync('generated_icon.png', buffer);
console.log('generated_icon.png created successfully');
